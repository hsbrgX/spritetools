package app.spritetool;

import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.File;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;

import java.io.IOException;
import java.io.OutputStream;
import java.util.Locale;

/**
 * JavaScript bridge exposed to the WebView UI as {@code SpriteToolNative}
 * (alias {@code NativeBridge}).
 *
 * <ul>
 *   <li>{@code packJson(json)} — Rust MaxRects/shelf packer, JSON in/out.
 *       On failure returns {@code {"error":"..."}}.</li>
 *   <li>{@code plistJson(json)} — Rust Cocos2d plist (format 2) generator;
 *       returns plist text or {@code {"error":"..."}}.</li>
 *   <li>{@code characterXmlJson(json)} — Rust character XML generator;
 *       returns XML text or {@code {"error":"..."}}.</li>
 *   <li>{@code saveBase64(name, base64)} — saves to Download/SpriteTool/
 *       via MediaStore; returns the relative path or {@code "ERROR: ..."}.</li>
 *   <li>{@code setLocalhost(enabled)} — starts/stops the 127.0.0.1:8765
 *       asset server; returns a status string.</li>
 * </ul>
 */
public class NativeBridge {
    private static final boolean NATIVE_LOADED;

    static {
        boolean ok;
        try {
            System.loadLibrary("spritetool");
            ok = true;
        } catch (UnsatisfiedLinkError e) {
            ok = false;
        }
        NATIVE_LOADED = ok;
    }

    private final Context context;
    private final LocalhostServer localhostServer;

    NativeBridge(Context context) {
        this.context = context.getApplicationContext();
        this.localhostServer = new LocalhostServer(context.getAssets());
    }

    @JavascriptInterface
    public boolean isNativeLoaded() {
        return NATIVE_LOADED;
    }

    /** Rust packer. JNI: Java_app_spritetool_NativeBridge_packJson. */
    @JavascriptInterface
    public native String packJson(String json);

    /** Rust Cocos2d plist generator. */
    @JavascriptInterface
    public native String plistJson(String json);

    /** Rust character XML generator. */
    @JavascriptInterface
    public native String characterXmlJson(String json);

    /**
     * Save base64-encoded bytes (a {@code data:...;base64,} prefix is
     * allowed) to Download/SpriteTool/ via MediaStore (Android 10+).
     * Returns e.g. {@code "Download/SpriteTool/sheet.png"} or
     * {@code "ERROR: ..."}.
     */
    @JavascriptInterface
    public String saveBase64(String name, String base64) {
        try {
            String safeName = sanitizeFileName(name);
            String data = base64 == null ? "" : base64.trim();
            int comma = data.indexOf(',');
            if (data.startsWith("data:") && comma >= 0) {
                data = data.substring(comma + 1);
            }
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);

            String mime = mimeTypeFor(safeName);
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH,
                    Environment.DIRECTORY_DOWNLOADS + "/SpriteTool");
            values.put(MediaStore.Downloads.IS_PENDING, 1);

            Uri uri = context.getContentResolver()
                    .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                return "ERROR: MediaStore insert failed";
            }
            try (OutputStream out = context.getContentResolver().openOutputStream(uri)) {
                if (out == null) {
                    throw new IOException("cannot open output stream");
                }
                out.write(bytes);
            }
            values.clear();
            values.put(MediaStore.Downloads.IS_PENDING, 0);
            context.getContentResolver().update(uri, values, null, null);
            // Note: MediaStore may rename on collision (e.g. "sheet (1).png").
            return Environment.DIRECTORY_DOWNLOADS + "/SpriteTool/" + safeName;
        } catch (Exception e) {
            return "ERROR: " + e.getMessage();
        }
    }

    /**
     * Start/stop the loopback asset server on 127.0.0.1:8765.
     * Returns "running http://127.0.0.1:8765/", "stopped", or "ERROR: ...".
     * From a laptop: {@code adb forward tcp:8765 tcp:8765}, then open
     * http://127.0.0.1:8765/ in the laptop browser.
     */
    @JavascriptInterface
    public String setLocalhost(boolean enabled) {
        return enabled ? localhostServer.start() : localhostServer.stop();
    }

    @JavascriptInterface
    public boolean isLocalhostRunning() {
        return localhostServer.isRunning();
    }

    /**
     * Auto-lock fitur eksklusif NarutoSenki ReEngine (fpsTarget,
     * setMonGo, setCinematic): terbuka hanya bila folder
     * Internal Storage/NarutoSenkiReEngine terdeteksi.
     * Return: "unlocked" | "locked-nofolder" | "locked-noperm".
     */
    @JavascriptInterface
    public String reEngineStatus() {
        try {
            File dir = new File(Environment.getExternalStorageDirectory(),
                    "NarutoSenkiReEngine");
            if (dir.isDirectory()) return "unlocked";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                    && !Environment.isExternalStorageManager()) {
                return "locked-noperm";
            }
            return "locked-nofolder";
        } catch (Exception e) {
            return "locked-noperm";
        }
    }

    /** Minta izin akses semua file (untuk deteksi folder ReEngine). */
    @JavascriptInterface
    public boolean requestReEngineAccess() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                    && !Environment.isExternalStorageManager()) {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                        Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                return true;
            }
            return false;
        } catch (Exception e) {
            try {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                return true;
            } catch (Exception e2) {
                return false;
            }
        }
    }

    void shutdown() {
        localhostServer.stop();
    }

    private static String sanitizeFileName(String name) {
        String n = name == null ? "" : name.trim();
        int slash = Math.max(n.lastIndexOf('/'), n.lastIndexOf('\\'));
        if (slash >= 0) {
            n = n.substring(slash + 1);
        }
        n = n.replaceAll("[\\x00-\\x1F]", "").trim();
        if (n.isEmpty() || n.equals(".") || n.equals("..")) {
            n = "spritetool-export.bin";
        }
        return n;
    }

    private static String mimeTypeFor(String fileName) {
        String ext = "";
        int dot = fileName.lastIndexOf('.');
        if (dot >= 0 && dot < fileName.length() - 1) {
            ext = fileName.substring(dot + 1).toLowerCase(Locale.ROOT);
        }
        switch (ext) {
            case "plist":
            case "xml":
                return "application/xml";
            case "json":
                return "application/json";
            case "txt":
                return "text/plain";
            default:
                String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return mime != null ? mime : "application/octet-stream";
        }
    }
}
