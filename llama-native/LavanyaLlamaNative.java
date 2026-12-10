package com.lavanya.llm;

import android.util.Log;

public final class LavanyaLlamaNative {
    private static final String TAG = "LavanyaLlamaNative";
    private static volatile boolean sLoaded = false;

    static {
        try {
            System.loadLibrary("lavanya_llama");
            sLoaded = true;
            Log.i(TAG, "liblavanya_llama.so loaded successfully.");
        } catch (Throwable t) {
            sLoaded = false;
            Log.w(TAG, "liblavanya_llama.so not available on this device/build: " + t.getMessage());
        }
    }

    public static boolean isLoaded() {
        return sLoaded;
    }

    public interface StreamCallback {
        void onToken(String piece);
        void onDone(int tokenCount, double tokensPerSec);
        void onError(String message);
    }

    public static native String nativeLoadModel(String modelPath, int nCtx, int nThreads);
    public static native void nativeGenerateStream(String[] roles, String[] contents, int maxTokens, float temperature, StreamCallback callback);
    public static native void nativeStop();
    public static native void nativeUnload();
}
