#include <jni.h>
#include <android/log.h>
#include <atomic>
#include <chrono>
#include <cstring>
#include <mutex>
#include <string>
#include <vector>

#include "llama.h"

#define LOG_TAG "LavanyaLlamaJNI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

namespace {
std::mutex g_engine_mutex;
llama_model* g_model = nullptr;
const llama_vocab* g_vocab = nullptr;
int32_t g_n_ctx = 2048;
int32_t g_n_threads = 4;
std::string g_loaded_path;
std::atomic<bool> g_stop_flag{false};
std::atomic<bool> g_backend_ready{false};

void ensure_backend() {
    bool expected = false;
    if (g_backend_ready.compare_exchange_strong(expected, true)) {
        llama_backend_init();
    }
}

// Check if trailing bytes form an incomplete UTF-8 sequence (critical for Devanagari Marathi 3-byte chars!)
size_t find_valid_utf8_prefix(const std::string& s) {
    size_t i = 0;
    const size_t n = s.size();
    while (i < n) {
        unsigned char c = static_cast<unsigned char>(s[i]);
        size_t need = 1;
        if ((c & 0x80) == 0x00) need = 1;
        else if ((c & 0xE0) == 0xC0) need = 2;
        else if ((c & 0xF0) == 0xE0) need = 3;
        else if ((c & 0xF8) == 0xF0) need = 4;
        else { i += 1; continue; } // stray byte
        if (i + need > n) break;
        i += need;
    }
    return i;
}

std::string format_chat_fallback(const std::vector<std::string>& roles, const std::vector<std::string>& contents) {
    std::string out;
    for (size_t i = 0; i < roles.size(); ++i) {
        out += "<|im_start|>" + roles[i] + "\n" + contents[i] + "<|im_end|>\n";
    }
    out += "<|im_start|>assistant\n";
    return out;
}

std::string build_prompt(llama_model* model, const std::vector<std::string>& roles, const std::vector<std::string>& contents) {
    const char* tmpl = llama_model_chat_template(model, nullptr);
    std::vector<llama_chat_message> msgs;
    msgs.reserve(roles.size());
    for (size_t i = 0; i < roles.size(); ++i) {
        msgs.push_back({roles[i].c_str(), contents[i].c_str()});
    }
    if (tmpl && tmpl[0] != '\0') {
        int32_t needed = llama_chat_apply_template(tmpl, msgs.data(), msgs.size(), true, nullptr, 0);
        if (needed > 0) {
            std::string formatted(static_cast<size_t>(needed) + 1, '\0');
            int32_t written = llama_chat_apply_template(tmpl, msgs.data(), msgs.size(), true, formatted.data(), static_cast<int32_t>(formatted.size()));
            if (written > 0) {
                formatted.resize(static_cast<size_t>(written));
                return formatted;
            }
        }
    }
    return format_chat_fallback(roles, contents);
}
} // namespace

extern "C" {

JNIEXPORT jstring JNICALL
Java_com_lavanya_llm_LavanyaLlamaNative_nativeLoadModel(
        JNIEnv* env,
        jclass /*clazz*/,
        jstring jPath,
        jint nCtx,
        jint nThreads) {
    ensure_backend();
    const char* cPath = env->GetStringUTFChars(jPath, nullptr);
    std::string pathStr = cPath ? cPath : "";
    if (cPath) env->ReleaseStringUTFChars(jPath, cPath);

    g_stop_flag.store(true);
    std::lock_guard<std::mutex> lock(g_engine_mutex);

    if (g_model != nullptr) {
        llama_model_free(g_model);
        g_model = nullptr;
        g_vocab = nullptr;
        g_loaded_path.clear();
    }

    llama_model_params mparams = llama_model_default_params();
    mparams.n_gpu_layers = 0;
    mparams.use_mmap = true;
    mparams.use_mlock = false;

    LOGI("Loading GGUF model: %s", pathStr.c_str());
    llama_model* model = llama_model_load_from_file(pathStr.c_str(), mparams);
    if (!model) {
        LOGE("Failed to load GGUF model: %s", pathStr.c_str());
        return env->NewStringUTF("ERR:मॉडेल लोड करता आले नाही (अवैध .gguf फाईल किंवा अपुरी RAM).");
    }

    const llama_vocab* vocab = llama_model_get_vocab(model);
    if (!vocab) {
        llama_model_free(model);
        return env->NewStringUTF("ERR:मॉडेल व्होकॅब्युलरी वाचता आली नाही.");
    }

    g_model = model;
    g_vocab = vocab;
    g_n_ctx = nCtx > 512 ? nCtx : 2048;
    g_n_threads = nThreads > 0 ? nThreads : 4;
    g_loaded_path = pathStr;
    g_stop_flag.store(false);

    LOGI("Model loaded OK! nCtx=%d nThreads=%d", g_n_ctx, g_n_threads);
    return env->NewStringUTF("OK");
}

JNIEXPORT void JNICALL
Java_com_lavanya_llm_LavanyaLlamaNative_nativeStop(JNIEnv* /*env*/, jclass /*clazz*/) {
    g_stop_flag.store(true);
}

JNIEXPORT void JNICALL
Java_com_lavanya_llm_LavanyaLlamaNative_nativeUnload(JNIEnv* /*env*/, jclass /*clazz*/) {
    g_stop_flag.store(true);
    std::lock_guard<std::mutex> lock(g_engine_mutex);
    if (g_model != nullptr) {
        llama_model_free(g_model);
        g_model = nullptr;
        g_vocab = nullptr;
        g_loaded_path.clear();
        LOGI("Model unloaded cleanly.");
    }
}

JNIEXPORT void JNICALL
Java_com_lavanya_llm_LavanyaLlamaNative_nativeGenerateStream(
        JNIEnv* env,
        jclass /*clazz*/,
        jobjectArray jRoles,
        jobjectArray jContents,
        jint maxTokens,
        jfloat temperature,
        jobject callbackObj) {
    jclass cbClass = env->GetObjectClass(callbackObj);
    jmethodID midToken = env->GetMethodID(cbClass, "onToken", "(Ljava/lang/String;)V");
    jmethodID midDone = env->GetMethodID(cbClass, "onDone", "(ID)V");
    jmethodID midError = env->GetMethodID(cbClass, "onError", "(Ljava/lang/String;)V");

    auto emitError = [&](const char* msg) {
        jstring jm = env->NewStringUTF(msg);
        env->CallVoidMethod(callbackObj, midError, jm);
        env->DeleteLocalRef(jm);
    };

    std::lock_guard<std::mutex> lock(g_engine_mutex);
    if (!g_model || !g_vocab) {
        emitError("कोणतेही .gguf मॉडेल लोड केलेले नाही.");
        return;
    }

    g_stop_flag.store(false);

    const jsize count = env->GetArrayLength(jRoles);
    std::vector<std::string> roles;
    std::vector<std::string> contents;
    roles.reserve(count);
    contents.reserve(count);
    for (jsize i = 0; i < count; ++i) {
        auto jr = static_cast<jstring>(env->GetObjectArrayElement(jRoles, i));
        auto jc = static_cast<jstring>(env->GetObjectArrayElement(jContents, i));
        const char* cr = jr ? env->GetStringUTFChars(jr, nullptr) : "user";
        const char* cc = jc ? env->GetStringUTFChars(jc, nullptr) : "";
        roles.emplace_back(cr ? cr : "user");
        contents.emplace_back(cc ? cc : "");
        if (jr && cr) env->ReleaseStringUTFChars(jr, cr);
        if (jc && cc) env->ReleaseStringUTFChars(jc, cc);
        if (jr) env->DeleteLocalRef(jr);
        if (jc) env->DeleteLocalRef(jc);
    }

    std::string prompt = build_prompt(g_model, roles, contents);

    // Tokenize prompt
    int32_t n_prompt = -llama_tokenize(g_vocab, prompt.c_str(), static_cast<int32_t>(prompt.size()), nullptr, 0, true, true);
    if (n_prompt <= 0) {
        emitError("प्रॉम्प्ट टोकनायझेशन अयशस्वी.");
        return;
    }
    std::vector<llama_token> prompt_tokens(static_cast<size_t>(n_prompt));
    if (llama_tokenize(g_vocab, prompt.c_str(), static_cast<int32_t>(prompt.size()), prompt_tokens.data(), n_prompt, true, true) < 0) {
        emitError("प्रॉम्प्ट टोकनायझेशन एरर.");
        return;
    }

    const int32_t n_batch = 512;
    if (n_prompt >= g_n_ctx - 64) {
        // Trim from beginning if prompt exceeds context window
        int32_t keep = std::max(128, g_n_ctx - 128);
        prompt_tokens.erase(prompt_tokens.begin(), prompt_tokens.end() - keep);
        n_prompt = static_cast<int32_t>(prompt_tokens.size());
    }

    llama_context_params cparams = llama_context_default_params();
    cparams.n_ctx = static_cast<uint32_t>(g_n_ctx);
    cparams.n_batch = static_cast<uint32_t>(n_batch);
    cparams.n_threads = g_n_threads;
    cparams.n_threads_batch = g_n_threads;
    cparams.no_perf = true;

    llama_context* ctx = llama_init_from_model(g_model, cparams);
    if (!ctx) {
        emitError("RAM कमी असल्यामुळे Context तयार होऊ शकला नाही. Context Size 1024 करून पहा.");
        return;
    }

    // Evaluate prompt in safe n_batch chunks
    bool eval_ok = true;
    for (int32_t pos = 0; pos < n_prompt; pos += n_batch) {
        if (g_stop_flag.load()) { eval_ok = false; break; }
        int32_t chunk = std::min(n_batch, n_prompt - pos);
        llama_batch batch = llama_batch_get_one(prompt_tokens.data() + pos, chunk);
        if (llama_decode(ctx, batch) != 0) {
            eval_ok = false;
            emitError("प्रॉम्प्ट प्रोसेसिंगमध्ये त्रुटी (llama_decode).");
            break;
        }
    }

    if (!eval_ok) {
        llama_free(ctx);
        if (g_stop_flag.load()) {
            env->CallVoidMethod(callbackObj, midDone, 0, 0.0);
        }
        return;
    }

    auto sparams = llama_sampler_chain_default_params();
    sparams.no_perf = true;
    llama_sampler* smpl = llama_sampler_chain_init(sparams);
    llama_sampler_chain_add(smpl, llama_sampler_init_top_k(40));
    llama_sampler_chain_add(smpl, llama_sampler_init_top_p(0.92f, 1));
    llama_sampler_chain_add(smpl, llama_sampler_init_min_p(0.05f, 1));
    llama_sampler_chain_add(smpl, llama_sampler_init_temp(temperature > 0.05f ? temperature : 0.7f));
    llama_sampler_chain_add(smpl, llama_sampler_init_dist(LLAMA_DEFAULT_SEED));

    const auto t_start = std::chrono::steady_clock::now();
    int32_t generated = 0;
    const int32_t limit = std::min<int32_t>(maxTokens > 32 ? maxTokens : 512, std::max<int32_t>(64, g_n_ctx - n_prompt - 8));
    std::string utf8_pending;
    char piece_buf[256];

    for (int32_t step = 0; step < limit; ++step) {
        if (g_stop_flag.load()) break;

        llama_token tok = llama_sampler_sample(smpl, ctx, -1);
        if (llama_vocab_is_eog(g_vocab, tok)) break;

        int32_t n_bytes = llama_token_to_piece(g_vocab, tok, piece_buf, sizeof(piece_buf), 0, true);
        if (n_bytes > 0) {
            utf8_pending.append(piece_buf, static_cast<size_t>(n_bytes));
            size_t valid_len = find_valid_utf8_prefix(utf8_pending);
            if (valid_len > 0) {
                std::string chunk = utf8_pending.substr(0, valid_len);
                utf8_pending.erase(0, valid_len);
                jstring jChunk = env->NewStringUTF(chunk.c_str());
                if (jChunk) {
                    env->CallVoidMethod(callbackObj, midToken, jChunk);
                    env->DeleteLocalRef(jChunk);
                }
            }
        }

        generated += 1;
        llama_batch next_batch = llama_batch_get_one(&tok, 1);
        if (llama_decode(ctx, next_batch) != 0) break;
    }

    const auto t_end = std::chrono::steady_clock::now();
    double elapsed_sec = std::chrono::duration<double>(t_end - t_start).count();
    double tps = elapsed_sec > 0.01 ? (static_cast<double>(generated) / elapsed_sec) : 0.0;

    llama_sampler_free(smpl);
    llama_free(ctx);

    env->CallVoidMethod(callbackObj, midDone, generated, tps);
}

} // extern "C"
