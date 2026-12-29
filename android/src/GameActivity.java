package ru.sknt.irobot;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;

public final class GameActivity extends Activity {
    private WebView game;
    private FrameLayout root;
    private boolean busy;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets edge = insets.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(edge.left, edge.top, edge.right, edge.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        immersive();
        PackageInfo provider = WebView.getCurrentWebViewPackage();
        if (provider == null || !supported(provider.versionName)) {
            problem("Для игры обновите Android System WebView или Chrome, затем снова откройте приложение.");
            return;
        }
        game = new WebView(this);
        game.setBackgroundColor(0xfffafbfc);
        game.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(false);
        game.setWebViewClient(new Client());
        root.addView(game);
        game.loadUrl(GameFiles.HOME);
    }

    private static boolean supported(String version) {
        try {
            return Integer.parseInt(version.split("\\.", 2)[0]) >= 108;
        } catch (RuntimeException badVersion) {
            return false;
        }
    }

    private void problem(String message) {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this).setTitle(R.string.app_name).setMessage(message)
            .setPositiveButton("Повторить", (d, i) -> recreate())
            .setNegativeButton("Закрыть", (d, i) -> finish())
            .setOnCancelListener(d -> finish()).show();
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if ("GET".equals(request.getMethod())) {
                if (!request.isForMainFrame() && GameFiles.network(url)) return null;
                String path = GameFiles.local(url);
                String type = path == null ? null : GameFiles.mime(path);
                if (type != null) {
                    var headers = new HashMap<String, String>();
                    headers.put("Content-Security-Policy", GameFiles.POLICY);
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Referrer-Policy", "no-referrer");
                    headers.put("Cache-Control", "no-store");
                    try {
                        return new WebResourceResponse(type, null, 200, "OK", headers, getAssets().open(path));
                    } catch (IOException missing) {
                        // An absent local file must never fall through to a network load.
                    }
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), null);
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (request.isForMainFrame() && request.hasGesture() && GameFiles.external(request.getUrl().toString())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException unavailable) {
                    Toast.makeText(GameActivity.this, "На устройстве нет браузера для этой ссылки", Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (!GameFiles.HOME.equals(url)) return;
            view.evaluateJavascript("typeof window.irobot === 'object'", ok -> {
                if (view == game && !"true".equals(ok)) problem("Не удалось запустить игру. Проверьте обновления Android System WebView.");
            });
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (game == view) {
                dispose();
                problem("Android остановил игру. Загрузить последнее сохранение?");
            }
            return true;
        }
    }

    private void back() {
        if (busy) return;
        if (game == null) { finish(); return; }
        busy = true;
        game.evaluateJavascript("window.irobot?.back()", handled -> {
            busy = false;
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { back(); }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }

    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        immersive();
        root.requestApplyInsets();
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.irobot?.suspend()", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    private void dispose() {
        if (game == null) return;
        root.removeView(game);
        game.destroy();
        game = null;
    }

    @Override protected void onDestroy() {
        dispose();
        super.onDestroy();
    }
}
