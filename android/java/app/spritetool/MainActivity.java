package app.spritetool;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Fullscreen WebView shell. Loads the Material 3 UI from
 * file:///android_asset/index.html, exposes {@link NativeBridge} to
 * JavaScript as {@code SpriteToolNative} (alias {@code NativeBridge}),
 * handles {@code <input type="file">} (including multiple selection),
 * and injects Android 12+ dynamic (Monet) colors as CSS variables:
 * --accent, --accent2, --surface, --on-surface, --bg (plus --dark: 0/1).
 * Dark mode follows the system uiMode.
 */
public class MainActivity extends Activity {
    private static final int REQUEST_FILE_CHOOSER = 1001;

    private WebView webView;
    private NativeBridge bridge;
    private ValueCallback<Uri[]> fileChooserCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        bridge = new NativeBridge(this);
        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        // Edge-to-edge (enforced on targetSdk 35+): pad for system bars.
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            int left, top, right, bottom;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                left = bars.left;
                top = bars.top;
                right = bars.right;
                bottom = bars.bottom;
            } else {
                left = insets.getSystemWindowInsetLeft();
                top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getSystemWindowInsetBottom();
            }
            view.setPadding(left, top, right, bottom);
            return insets;
        });

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);

        webView.addJavascriptInterface(bridge, "SpriteToolNative");
        webView.addJavascriptInterface(bridge, "NativeBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Keep navigation inside the WebView (assets / localhost).
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                injectDynamicColors();
                view.evaluateJavascript(
                    "window.__stReEngineCheck && window.__stReEngineCheck()", null);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view,
                                             ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileChooserCallback != null) {
                    fileChooserCallback.onReceiveValue(null);
                }
                fileChooserCallback = callback;

                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                String[] acceptTypes = params.getAcceptTypes();
                List<String> mimes = new ArrayList<>();
                if (acceptTypes != null) {
                    for (String type : acceptTypes) {
                        if (type != null && !type.trim().isEmpty()) {
                            // Accept entries may be ".png" extensions; only
                            // forward real MIME types, default to */*.
                            String t = type.trim();
                            if (t.contains("/")) {
                                mimes.add(t);
                            }
                        }
                    }
                }
                if (mimes.size() == 1) {
                    intent.setType(mimes.get(0));
                } else {
                    intent.setType("*/*");
                    if (mimes.size() > 1) {
                        intent.putExtra(Intent.EXTRA_MIME_TYPES,
                                mimes.toArray(new String[0]));
                    }
                }
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(intent, REQUEST_FILE_CHOOSER);
                } catch (Exception e) {
                    fileChooserCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
                return true;
            }
        });

        setContentView(webView);
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/index.html");
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Deteksi ulang folder NarutoSenkiReEngine (auto-lock fitur
        // ReEngine) tiap aplikasi kembali ke depan, mis. sesudah
        // memberi izin akses semua file di Settings.
        if (webView != null) {
            webView.evaluateJavascript(
                "window.__stReEngineCheck && window.__stReEngineCheck()", null);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQUEST_FILE_CHOOSER || fileChooserCallback == null) {
            return;
        }
        Uri[] results = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int count = data.getClipData().getItemCount();
                results = new Uri[count];
                for (int i = 0; i < count; i++) {
                    results[i] = data.getClipData().getItemAt(i).getUri();
                }
            } else if (data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
        }
        fileChooserCallback.onReceiveValue(results);
        fileChooserCallback = null;
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // uiMode (dark/light) or orientation changed without reload:
        // refresh the injected dynamic colors.
        injectDynamicColors();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    private long lastBackAt = 0;

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        // JS menutup fullscreen/popup/drag dulu ("handled"). Selain itu
        // perlu Back kedua dalam 2 detik untuk keluar (anti tidak sengaja).
        webView.evaluateJavascript(
            "window.__stBack ? window.__stBack() : 'confirm'",
            value -> {
                if (value != null && value.contains("handled")) {
                    lastBackAt = 0;
                    return;
                }
                long now = System.currentTimeMillis();
                if (now - lastBackAt < 2000) {
                    finish();
                } else {
                    lastBackAt = now;
                    webView.evaluateJavascript(
                        "window.__stBackToast && window.__stBackToast()", null);
                }
            });
    }

    @Override
    protected void onDestroy() {
        if (bridge != null) {
            bridge.shutdown();
        }
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) {
                parent.removeView(webView);
            }
            webView.removeJavascriptInterface("SpriteToolNative");
            webView.removeJavascriptInterface("NativeBridge");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    // ------------------------------------------------------ dynamic color

    private boolean isDarkMode() {
        int mode = getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private int systemColor(int resId, int fallback) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                return getResources().getColor(resId, getTheme());
            } catch (Exception ignored) {
                // fall through to fallback
            }
        }
        return fallback;
    }

    /**
     * Inject Monet dynamic colors as CSS variables on :root and fire a
     * {@code spritetool-theme} CustomEvent with the same values.
     * Fallbacks are Material 3 baseline colors for Android < 12.
     */
    private void injectDynamicColors() {
        if (webView == null) {
            return;
        }
        boolean dark = isDarkMode();
        // Pasangan container/on-container Material 3 supaya teks selalu
        // kontras di atas permukaan berwarna, terang maupun gelap.
        int accent, onAccent, accentContainer, onAccentContainer;
        int accent2, onAccent2, accent2Container, onAccent2Container;
        int surface, surface2, onSurface, bg, muted, line;
        if (dark) {
            accent = systemColor(android.R.color.system_accent1_200, 0xFFD0BCFF);
            onAccent = systemColor(android.R.color.system_accent1_800, 0xFF381E72);
            accentContainer = systemColor(android.R.color.system_accent1_700, 0xFF4F378B);
            onAccentContainer = systemColor(android.R.color.system_accent1_100, 0xFFEADDFF);
            accent2 = systemColor(android.R.color.system_accent2_200, 0xFFCCC2DC);
            onAccent2 = systemColor(android.R.color.system_accent2_800, 0xFF332D41);
            accent2Container = systemColor(android.R.color.system_accent2_700, 0xFF4A4458);
            onAccent2Container = systemColor(android.R.color.system_accent2_100, 0xFFE8DEF8);
            surface = systemColor(android.R.color.system_neutral1_900, 0xFF141218);
            surface2 = systemColor(android.R.color.system_neutral2_800, 0xFF2B2930);
            onSurface = systemColor(android.R.color.system_neutral1_50, 0xFFE6E0E9);
            bg = systemColor(android.R.color.system_neutral1_900, 0xFF141218);
            muted = systemColor(android.R.color.system_neutral2_200, 0xFFCAC4D0);
            line = systemColor(android.R.color.system_neutral2_600, 0xFF49454F);
        } else {
            accent = systemColor(android.R.color.system_accent1_600, 0xFF6750A4);
            onAccent = systemColor(android.R.color.system_accent1_50, 0xFFFFFFFF);
            accentContainer = systemColor(android.R.color.system_accent1_100, 0xFFEADDFF);
            onAccentContainer = systemColor(android.R.color.system_accent1_900, 0xFF21005D);
            accent2 = systemColor(android.R.color.system_accent2_600, 0xFF625B71);
            onAccent2 = systemColor(android.R.color.system_accent2_50, 0xFFFFFFFF);
            accent2Container = systemColor(android.R.color.system_accent2_100, 0xFFE8DEF8);
            onAccent2Container = systemColor(android.R.color.system_accent2_900, 0xFF1D192B);
            surface = systemColor(android.R.color.system_neutral1_50, 0xFFFEF7FF);
            surface2 = systemColor(android.R.color.system_neutral2_100, 0xFFF5EEFA);
            onSurface = systemColor(android.R.color.system_neutral1_900, 0xFF1D1B20);
            bg = systemColor(android.R.color.system_neutral1_50, 0xFFFEF7FF);
            muted = systemColor(android.R.color.system_neutral2_700, 0xFF49454F);
            line = systemColor(android.R.color.system_neutral2_200, 0xFFCAC4D0);
        }
        StringBuilder vars = new StringBuilder();
        appendVar(vars, "--accent", accent);
        appendVar(vars, "--on-accent", onAccent);
        appendVar(vars, "--accent-container", accentContainer);
        appendVar(vars, "--on-accent-container", onAccentContainer);
        appendVar(vars, "--accent2", accent2);
        appendVar(vars, "--on-accent2", onAccent2);
        appendVar(vars, "--accent2-container", accent2Container);
        appendVar(vars, "--on-accent2-container", onAccent2Container);
        appendVar(vars, "--surface", surface);
        appendVar(vars, "--surface-2", surface2);
        appendVar(vars, "--on-surface", onSurface);
        appendVar(vars, "--bg", bg);
        appendVar(vars, "--muted", muted);
        appendVar(vars, "--line", line);
        appendVar(vars, "--on-hero", onAccentContainer);
        String js = "(function(){"
                + "var r=document.documentElement;"
                + vars
                + "r.style.setProperty('--dark','" + (dark ? "1" : "0") + "');"
                + "r.style.colorScheme='" + (dark ? "dark" : "light") + "';"
                + "window.dispatchEvent(new CustomEvent('spritetool-theme',{detail:{dark:"
                + dark + "}}));"
                + "})()";
        webView.evaluateJavascript(js, null);
    }

    private static void appendVar(StringBuilder sb, String name, int color) {
        sb.append("r.style.setProperty('").append(name).append("','")
                .append(hex(color)).append("');");
    }

    private static String hex(int color) {
        return String.format(Locale.ROOT, "#%02X%02X%02X",
                Color.red(color), Color.green(color), Color.blue(color));
    }
}
