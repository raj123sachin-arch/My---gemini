/* ============================================================================
   Lavanya AI v90 — Safe Native Patcher for Offline llama.cpp (.gguf) Bridge
   Run right after `node android-patch.js` in GitHub Actions build-android-apk.yml
   ============================================================================ */
const fs = require('fs');
const path = require('path');

const javaDestDir = 'android/app/src/main/java/com/lavanya/llm';
fs.mkdirSync(javaDestDir, { recursive: true });
fs.copyFileSync('llama-native/LavanyaLlamaNative.java', path.join(javaDestDir, 'LavanyaLlamaNative.java'));
fs.copyFileSync('llama-native/LocalLlmBridge.java', path.join(javaDestDir, 'LocalLlmBridge.java'));
console.log('[v90] Copied LavanyaLlamaNative.java & LocalLlmBridge.java');

// 1. Copy compiled arm64-v8a liblavanya_llama.so if available
const prebuiltSo = 'llama-native/prebuilt/arm64-v8a/liblavanya_llama.so';
const hasSo = fs.existsSync(prebuiltSo) && fs.statSync(prebuiltSo).size > 50000;
if (hasSo) {
  const jniDir = 'android/app/src/main/jniLibs/arm64-v8a';
  fs.mkdirSync(jniDir, { recursive: true });
  fs.copyFileSync(prebuiltSo, path.join(jniDir, 'liblavanya_llama.so'));
  console.log('[v90] Bundled jniLibs/arm64-v8a/liblavanya_llama.so');
} else {
  console.log('[v90] WARNING: liblavanya_llama.so not found — Java bridge installed, native inference will remain disabled until build-llama.sh runs.');
}

// 2. Patch AndroidManifest.xml with android:largeHeap="true"
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  if (!xml.includes('android:largeHeap=')) {
    xml = xml.replace('<application', '<application android:largeHeap="true"');
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('[v90] Enabled android:largeHeap="true" in AndroidManifest.xml');
  }
}

// 3. Patch android/app/build.gradle abiFilters "arm64-v8a" when .so is bundled
const gradlePath = 'android/app/build.gradle';
if (hasSo && fs.existsSync(gradlePath)) {
  let g = fs.readFileSync(gradlePath, 'utf8');
  if (!g.includes('abiFilters')) {
    g = g.replace(/defaultConfig\s*\{/, 'defaultConfig {\n        ndk {\n            abiFilters "arm64-v8a"\n        }');
    fs.writeFileSync(gradlePath, g, 'utf8');
    console.log('[v90] Configured arm64-v8a abiFilters in build.gradle');
  }
}

// 4. Locate MainActivity.java and wire window.AndroidLocalLLM + onActivityResult
function findMainActivity(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findMainActivity(full);
      if (hit) return hit;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActPath = findMainActivity('android/app/src/main/java');
if (!mainActPath) {
  console.error('[v90] ERROR: MainActivity.java not found!');
  process.exit(1);
}

let java = fs.readFileSync(mainActPath, 'utf8');

if (!java.includes('import com.lavanya.llm.LocalLlmBridge;')) {
  java = java.replace(/(package\s+[^;]+;\s*)/, '$1\nimport com.lavanya.llm.LocalLlmBridge;\nimport android.content.Intent;\n');
}

if (!java.includes('private LocalLlmBridge localLlmBridge;')) {
  java = java.replace(/(class\s+MainActivity\s+extends\s+[^{]+\{)/, '$1\n    private LocalLlmBridge localLlmBridge;\n');
}

if (!java.includes('AndroidLocalLLM')) {
  // Attach right after super.onCreate(...) or bridge.getWebView()
  const attachSnippet = [
    '        try {',
    '            if (this.bridge != null && this.bridge.getWebView() != null) {',
    '                localLlmBridge = new LocalLlmBridge(this, this.bridge.getWebView());',
    '                this.bridge.getWebView().addJavascriptInterface(localLlmBridge, "AndroidLocalLLM");',
    '            }',
    '        } catch (Throwable ignored) {}'
  ].join('\n');

  if (java.includes('super.onCreate(savedInstanceState);')) {
    java = java.replace('super.onCreate(savedInstanceState);', 'super.onCreate(savedInstanceState);\n' + attachSnippet);
  } else {
    java = java.replace(/(public\s+void\s+onCreate\s*\([^)]*\)\s*\{)/, '$1\n' + attachSnippet);
  }
}

if (!java.includes('localLlmBridge.handleActivityResult')) {
  if (/protected\s+void\s+onActivityResult\s*\(/.test(java)) {
    java = java.replace(
      /(protected\s+void\s+onActivityResult\s*\(\s*int\s+(\w+)\s*,\s*int\s+(\w+)\s*,\s*Intent\s+(\w+)\s*\)\s*\{)/,
      '$1\n        if (localLlmBridge != null && localLlmBridge.handleActivityResult($2, $3, $4)) return;'
    );
  } else {
    const methodBlock = [
      '',
      '    @Override',
      '    protected void onActivityResult(int requestCode, int resultCode, Intent data) {',
      '        if (localLlmBridge != null && localLlmBridge.handleActivityResult(requestCode, resultCode, data)) return;',
      '        super.onActivityResult(requestCode, resultCode, data);',
      '    }',
      ''
    ].join('\n');
    const lastBrace = java.lastIndexOf('}');
    java = java.slice(0, lastBrace) + methodBlock + '}\n';
  }
}

fs.writeFileSync(mainActPath, java, 'utf8');
console.log('[v90] Patched MainActivity.java cleanly with window.AndroidLocalLLM!');
