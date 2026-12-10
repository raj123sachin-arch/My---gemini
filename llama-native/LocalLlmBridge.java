package com.lavanya.llm;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.StatFs;
import android.provider.OpenableColumns;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class LocalLlmBridge {
    public static final int REQ_PICK_GGUF = 9042;

    private final Activity activity;
    private final WebView webView;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();
    private volatile String loadedFilename = "";
    private volatile long loadedSizeBytes = 0;

    public LocalLlmBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    private File getModelsDir() {
        File dir = activity.getExternalFilesDir("models");
        if (dir == null) dir = new File(activity.getFilesDir(), "models");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private void evalJs(final String js) {
        if (webView == null) return;
        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {}
        });
    }

    private long getFreeRamBytes() {
        ActivityManager am = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
        ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
        if (am != null) am.getMemoryInfo(mi);
        return mi.availMem;
    }

    @JavascriptInterface
    public boolean isAvailable() {
        return LavanyaLlamaNative.isLoaded();
    }

    @JavascriptInterface
    public String getDeviceInfoJson() {
        try {
            ActivityManager am = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            if (am != null) am.getMemoryInfo(mi);

            File dir = getModelsDir();
            StatFs sf = new StatFs(dir.getAbsolutePath());
            long freeStorageMb = sf.getAvailableBytes() / (1024L * 1024L);

            String[] abis = Build.SUPPORTED_ABIS != null ? Build.SUPPORTED_ABIS : new String[0];
            boolean is64 = false;
            for (String a : abis) {
                if ("arm64-v8a".equalsIgnoreCase(a)) { is64 = true; break; }
            }

            JSONObject obj = new JSONObject();
            obj.put("nativeLoaded", LavanyaLlamaNative.isLoaded());
            obj.put("abi", abis.length > 0 ? abis[0] : "unknown");
            obj.put("is64Bit", is64);
            obj.put("freeRamMb", mi.availMem / (1024L * 1024L));
            obj.put("totalRamMb", mi.totalMem / (1024L * 1024L));
            obj.put("freeStorageMb", freeStorageMb);
            obj.put("loadedFile", loadedFilename);
            obj.put("loadedSizeMb", loadedSizeBytes / (1024L * 1024L));
            obj.put("modelsDir", dir.getAbsolutePath());
            return obj.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    @JavascriptInterface
    public String listModelsJson() {
        JSONArray arr = new JSONArray();
        try {
            File[] files = getModelsDir().listFiles();
            if (files != null) {
                Arrays.sort(files, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                for (File f : files) {
                    if (f.isFile() && f.getName().toLowerCase().endsWith(".gguf") && f.length() > 1024 * 1024) {
                        JSONObject o = new JSONObject();
                        o.put("filename", f.getName());
                        o.put("sizeBytes", f.length());
                        o.put("sizeMb", f.length() / (1024.0 * 1024.0));
                        o.put("modifiedAt", f.lastModified());
                        arr.put(o);
                    }
                }
            }
        } catch (Exception ignored) {}
        return arr.toString();
    }

    @JavascriptInterface
    public String loadModel(final String filename, final int nCtx, final int nThreads) {
        try {
            if (!LavanyaLlamaNative.isLoaded()) {
                return new JSONObject().put("error", "llama.cpp नेटिव्ह लायब्ररी लोड नाही.").toString();
            }
            final File f = new File(getModelsDir(), new File(filename).getName());
            if (!f.exists() || !f.isFile()) {
                return new JSONObject().put("error", "फाईल सापडली नाही: " + filename).toString();
            }
            long avail = getFreeRamBytes();
            long required = (long) (f.length() * 1.35);
            if (avail > 0 && avail < required) {
                long freeMb = avail / (1024L * 1024L);
                long reqMb = required / (1024L * 1024L);
                return new JSONObject().put("error",
                    "OOM सुरक्षा इशारा: फोनमध्ये फक्त " + freeMb + " MB RAM मोकळी आहे; या मॉडेलसाठी किमान " + reqMb + " MB हवी. इतर ॲप्स बंद करून पुन्हा पहा.").toString();
            }

            evalJs("window.__lavanyaLlmOnLoadState && window.__lavanyaLlmOnLoadState('loading'," + JSONObject.quote(f.getName()) + ",'मॉडेल मेमरीत लोड होत आहे...');");

            executor.execute(() -> {
                String res = LavanyaLlamaNative.nativeLoadModel(f.getAbsolutePath(), nCtx, nThreads);
                if ("OK".equals(res)) {
                    loadedFilename = f.getName();
                    loadedSizeBytes = f.length();
                    evalJs("window.__lavanyaLlmOnLoadState && window.__lavanyaLlmOnLoadState('loaded'," + JSONObject.quote(f.getName()) + ",'Loaded');");
                } else {
                    loadedFilename = "";
                    loadedSizeBytes = 0;
                    String err = res != null ? res.replaceFirst("^ERR:", "") : "Load failed";
                    evalJs("window.__lavanyaLlmOnLoadState && window.__lavanyaLlmOnLoadState('error'," + JSONObject.quote(f.getName()) + "," + JSONObject.quote(err) + ");");
                }
            });
            return new JSONObject().put("ok", true).toString();
        } catch (Exception e) {
            return "{\"error\":\"Load error\"}";
        }
    }

    @JavascriptInterface
    public void unloadModel() {
        if (LavanyaLlamaNative.isLoaded()) {
            LavanyaLlamaNative.nativeStop();
            executor.execute(LavanyaLlamaNative::nativeUnload);
        }
        loadedFilename = "";
        loadedSizeBytes = 0;
    }

    @JavascriptInterface
    public boolean deleteModel(String filename) {
        try {
            File f = new File(getModelsDir(), new File(filename).getName());
            if (f.getName().equals(loadedFilename)) {
                unloadModel();
            }
            return f.exists() && f.delete();
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public String startDownload(String url, String filename) {
        try {
            DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return new JSONObject().put("error", "DownloadManager उपलब्ध नाही.").toString();

            String safeName = new File(filename).getName();
            File existing = new File(getModelsDir(), safeName);
            if (existing.exists()) existing.delete();

            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle("Lavanya Offline AI: " + safeName);
            req.setDescription("Downloading .gguf offline model...");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setAllowedOverMetered(true);
            req.setAllowedOverRoaming(true);
            req.setDestinationInExternalFilesDir(activity, "models", safeName);

            long id = dm.enqueue(req);
            return new JSONObject().put("ok", true).put("id", id).put("filename", safeName).toString();
        } catch (Exception e) {
            try {
                return new JSONObject().put("error", e.getMessage() != null ? e.getMessage() : "Download failed").toString();
            } catch (Exception ignored) {
                return "{\"error\":\"Download failed\"}";
            }
        }
    }

    @JavascriptInterface
    public String getDownloadsJson() {
        JSONArray arr = new JSONArray();
        try {
            DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return "[]";
            DownloadManager.Query q = new DownloadManager.Query();
            q.setFilterByStatus(DownloadManager.STATUS_RUNNING | DownloadManager.STATUS_PENDING | DownloadManager.STATUS_PAUSED);
            try (Cursor c = dm.query(q)) {
                if (c != null) {
                    int idxId = c.getColumnIndex(DownloadManager.COLUMN_ID);
                    int idxTitle = c.getColumnIndex(DownloadManager.COLUMN_TITLE);
                    int idxStatus = c.getColumnIndex(DownloadManager.COLUMN_STATUS);
                    int idxSoFar = c.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR);
                    int idxTotal = c.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES);
                    while (c.moveToNext()) {
                        String title = idxTitle >= 0 ? c.getString(idxTitle) : "";
                        if (title == null || !title.startsWith("Lavanya Offline AI:")) continue;
                        String fname = title.replace("Lavanya Offline AI:", "").trim();
                        int st = idxStatus >= 0 ? c.getInt(idxStatus) : 0;
                        String stStr = st == DownloadManager.STATUS_RUNNING ? "running" : (st == DownloadManager.STATUS_PAUSED ? "paused" : "pending");
                        JSONObject o = new JSONObject();
                        o.put("id", idxId >= 0 ? c.getLong(idxId) : 0);
                        o.put("filename", fname);
                        o.put("status", stStr);
                        o.put("downloadedBytes", idxSoFar >= 0 ? c.getLong(idxSoFar) : 0);
                        o.put("totalBytes", idxTotal >= 0 ? c.getLong(idxTotal) : 0);
                        arr.put(o);
                    }
                }
            }
        } catch (Exception ignored) {}
        return arr.toString();
    }

    @JavascriptInterface
    public boolean cancelDownload(long id) {
        try {
            DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
            return dm != null && dm.remove(id) > 0;
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public void pickLocalModel() {
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                activity.startActivityForResult(intent, REQ_PICK_GGUF);
            } catch (Exception e) {
                evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('error',0,'फाईल पिकर उघडता आला नाही.');");
            }
        });
    }

    public boolean handleActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != REQ_PICK_GGUF) return false;
        if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) return true;
        final Uri uri = data.getData();

        ioExecutor.execute(() -> {
            String displayName = "imported-model.gguf";
            long totalSize = -1;
            try (Cursor c = activity.getContentResolver().query(uri, null, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    int nameIdx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    int sizeIdx = c.getColumnIndex(OpenableColumns.SIZE);
                    if (nameIdx >= 0 && c.getString(nameIdx) != null) displayName = c.getString(nameIdx);
                    if (sizeIdx >= 0) totalSize = c.getLong(sizeIdx);
                }
            } catch (Exception ignored) {}

            if (!displayName.toLowerCase().endsWith(".gguf")) {
                evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('error',0,'कृपया फक्त .gguf मॉडेल फाईल निवडा.');");
                return;
            }

            final String safeName = displayName.replaceAll("[^a-zA-Z0-9._-]", "_");
            final File dest = new File(getModelsDir(), safeName);
            evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('copying',0," + JSONObject.quote("Copying " + safeName + "...") + ");");

            try (InputStream in = activity.getContentResolver().openInputStream(uri);
                 FileOutputStream out = new FileOutputStream(dest)) {
                if (in == null) throw new Exception("फाईल वाचता आली नाही.");
                byte[] buf = new byte[256 * 1024];
                long copied = 0;
                int lastPct = -1;
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    copied += n;
                    if (totalSize > 0) {
                        int pct = (int) Math.min(99, (copied * 100L) / totalSize);
                        if (pct >= lastPct + 5) {
                            lastPct = pct;
                            evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('copying'," + pct + "," + JSONObject.quote("Importing " + safeName) + ");");
                        }
                    }
                }
                evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('done',100," + JSONObject.quote(safeName + " तयार आहे!") + ");");
            } catch (Exception e) {
                if (dest.exists()) dest.delete();
                String msg = e.getMessage() != null ? e.getMessage() : "Copy failed";
                evalJs("window.__lavanyaLlmOnImportState && window.__lavanyaLlmOnImportState('error',0," + JSONObject.quote(msg) + ");");
            }
        });
        return true;
    }

    @JavascriptInterface
    public void generateStream(final String messagesJson, final int maxTokens, final float temperature) {
        if (!LavanyaLlamaNative.isLoaded()) {
            evalJs("window.__lavanyaLlmOnError && window.__lavanyaLlmOnError('llama.cpp नेटिव्ह इंजिन लोड नाही.');");
            return;
        }
        executor.execute(() -> {
            try {
                JSONArray arr = new JSONArray(messagesJson);
                String[] roles = new String[arr.length()];
                String[] contents = new String[arr.length()];
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject m = arr.getJSONObject(i);
                    roles[i] = m.optString("role", "user");
                    contents[i] = m.optString("content", "");
                }

                LavanyaLlamaNative.nativeGenerateStream(roles, contents, maxTokens, temperature, new LavanyaLlamaNative.StreamCallback() {
                    @Override
                    public void onToken(String piece) {
                        evalJs("window.__lavanyaLlmOnToken && window.__lavanyaLlmOnToken(" + JSONObject.quote(piece) + ");");
                    }

                    @Override
                    public void onDone(int tokenCount, double tokensPerSec) {
                        evalJs("window.__lavanyaLlmOnDone && window.__lavanyaLlmOnDone(" + tokenCount + "," + tokensPerSec + ");");
                    }

                    @Override
                    public void onError(String message) {
                        evalJs("window.__lavanyaLlmOnError && window.__lavanyaLlmOnError(" + JSONObject.quote(message) + ");");
                    }
                });
            } catch (Exception e) {
                String msg = e.getMessage() != null ? e.getMessage() : "Generation error";
                evalJs("window.__lavanyaLlmOnError && window.__lavanyaLlmOnError(" + JSONObject.quote(msg) + ");");
            }
        });
    }

    @JavascriptInterface
    public void stopGeneration() {
        if (LavanyaLlamaNative.isLoaded()) {
            LavanyaLlamaNative.nativeStop();
        }
    }
}
