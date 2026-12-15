package in.railquick.app;

import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Shader;
import android.graphics.drawable.ShapeDrawable;
import android.graphics.drawable.shapes.RectShape;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import androidx.browser.customtabs.CustomTabsSession;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private final List<ServerSocket> loopbackServers = new ArrayList<>();
    private final ExecutorService authExecutor = Executors.newCachedThreadPool();
    private volatile String lastDeliveredAuthTarget = "";
    private volatile long lastDeliveredAuthAt = 0L;
    private int lastTopBarColor = 0;
    private int lastBottomBarColor = 0;
    private Boolean lastDarkStatusIcons = null;
    private Boolean lastDarkNavIcons = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RailQuickAuthPlugin.class);
        super.onCreate(savedInstanceState);

        // Clean system bar boundaries so notch/status bar/nav bar NEVER overlap app headers on any screen size
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        updateSystemBars("#FFFFFF", "#FFFFFF", true, true);
        ViewCompat.requestApplyInsets(getWindow().getDecorView());

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebSettings settings = this.bridge.getWebView().getSettings();
            settings.setSupportZoom(false);
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
            settings.setTextZoom(98);
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);
        }

        warmChromeCustomTabs();
        startOAuthLoopbackReceivers();
        handleAuthIntent(getIntent());
    }

    public void updateSystemBars(
            final String topColorHex,
            final String bottomColorHex,
            final boolean darkStatusIcons,
            final boolean darkNavIcons) {
        runOnUiThread(() -> {
            try {
                final int topColor = Color.parseColor(topColorHex);
                final int bottomColor = Color.parseColor(bottomColorHex);
                if (topColor != lastTopBarColor) {
                    lastTopBarColor = topColor;
                    getWindow().setStatusBarColor(topColor);
                }
                if (bottomColor != lastBottomBarColor) {
                    lastBottomBarColor = bottomColor;
                    getWindow().setNavigationBarColor(bottomColor);
                }
                if (lastDarkStatusIcons == null
                        || lastDarkNavIcons == null
                        || lastDarkStatusIcons != darkStatusIcons
                        || lastDarkNavIcons != darkNavIcons) {
                    WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(
                            getWindow(), getWindow().getDecorView());
                    if (controller != null) {
                        if (lastDarkStatusIcons == null || lastDarkStatusIcons != darkStatusIcons) {
                            controller.setAppearanceLightStatusBars(darkStatusIcons);
                            lastDarkStatusIcons = darkStatusIcons;
                        }
                        if (lastDarkNavIcons == null || lastDarkNavIcons != darkNavIcons) {
                            controller.setAppearanceLightNavigationBars(darkNavIcons);
                            lastDarkNavIcons = darkNavIcons;
                        }
                    }
                }
            } catch (Exception ignored) {}
        });
    }

    private void warmChromeCustomTabs() {
        try {
            CustomTabsClient.bindCustomTabsService(this, "com.android.chrome", new CustomTabsServiceConnection() {
                @Override
                public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                    client.warmup(0L);
                    try {
                        CustomTabsSession session = client.newSession(null);
                        if (session != null) {
                            session.mayLaunchUrl(Uri.parse("https://accounts.google.com"), null, null);
                            session.mayLaunchUrl(Uri.parse("https://iywgzqgxgqjruaiojhnd.supabase.co"), null, null);
                        }
                    } catch (Exception ignored) {}
                }

                @Override
                public void onServiceDisconnected(ComponentName name) {}
            });
        } catch (Exception ignored) {}
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        String url = intent.getDataString();
        if (url != null && url.startsWith("in.railquick.app://")) {
            lastDeliveredAuthAt = System.currentTimeMillis();
            dispatchOAuthCallbackToJs(url);
        }
    }

    private void dispatchOAuthCallbackToJs(final String callbackUrl) {
        runOnUiThread(() -> {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                String js = "window.dispatchEvent(new CustomEvent('railquick:oauth-callback', { detail: "
                        + JSONObject.quote(callbackUrl)
                        + " }));";
                this.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private void bringAppToFrontFallback(final String callbackUrl, final long triggeredAt) {
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (lastDeliveredAuthAt > triggeredAt) {
                return;
            }
            dispatchOAuthCallbackToJs(callbackUrl);
            try {
                Intent intent = new Intent(MainActivity.this, MainActivity.class);
                intent.setAction(Intent.ACTION_VIEW);
                intent.setData(Uri.parse(callbackUrl));
                intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(intent);
            } catch (Exception ignored) {}
        }, 280);
    }

    private void startOAuthLoopbackReceivers() {
        int[] ports = new int[] { 5173, 3000 };
        for (final int port : ports) {
            authExecutor.submit(() -> {
                try {
                    ServerSocket server = new ServerSocket();
                    server.setReuseAddress(true);
                    server.bind(new InetSocketAddress(port), 32);
                    synchronized (loopbackServers) {
                        loopbackServers.add(server);
                    }
                    while (!server.isClosed()) {
                        Socket client = server.accept();
                        authExecutor.submit(() -> handleLoopbackClient(client));
                    }
                } catch (Exception ignored) {}
            });
        }
    }

    private void handleLoopbackClient(Socket client) {
        try (Socket sock = client) {
            sock.setTcpNoDelay(true);
            sock.setSoTimeout(1500);
            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8));
            String requestLine = reader.readLine();
            if (requestLine == null) return;

            String headerLine;
            while ((headerLine = reader.readLine()) != null && !headerLine.isEmpty()) {}

            String[] parts = requestLine.split(" ");
            String rawTarget = parts.length >= 2 ? parts[1] : "/";

            if (rawTarget.startsWith("/favicon")) {
                OutputStream out = sock.getOutputStream();
                out.write("HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n".getBytes(StandardCharsets.UTF_8));
                out.flush();
                return;
            }

            if (rawTarget.startsWith("/_rq_done")) {
                String encoded = "";
                int idx = rawTarget.indexOf("u=");
                if (idx != -1) {
                    encoded = URLDecoder.decode(rawTarget.substring(idx + 2), "UTF-8");
                }
                dispatchOAuthCallbackToJs("in.railquick.app://auth-callback" + encoded);
                byte[] ok = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nOK"
                        .getBytes(StandardCharsets.UTF_8);
                OutputStream out = sock.getOutputStream();
                out.write(ok);
                out.flush();
                return;
            }

            if (rawTarget.contains("code=") || rawTarget.contains("access_token=") || rawTarget.contains("error=")) {
                String targetDeepLink = "in.railquick.app://auth-callback" + rawTarget;
                long now = System.currentTimeMillis();
                if (!rawTarget.equals(lastDeliveredAuthTarget) || (now - lastDeliveredAuthAt) > 4000) {
                    lastDeliveredAuthTarget = rawTarget;
                    // Dispatch to WebView JS immediately AND schedule fallback Activity raise only if browser blocks 302
                    dispatchOAuthCallbackToJs(targetDeepLink);
                    bringAppToFrontFallback(targetDeepLink, now);
                }

                // Single clean 302 return from Chrome Custom Tabs straight back to RailQuick
                byte[] redirectBody = ("<html><head><meta http-equiv='refresh' content='0;url="
                        + targetDeepLink + "'/></head><body style='background:#fff'></body></html>")
                        .getBytes(StandardCharsets.UTF_8);
                String redirectHeaders = "HTTP/1.1 302 Found\r\n"
                        + "Location: " + targetDeepLink + "\r\n"
                        + "Content-Type: text/html; charset=utf-8\r\n"
                        + "Content-Length: " + redirectBody.length + "\r\n"
                        + "Cache-Control: no-store\r\n"
                        + "Connection: close\r\n\r\n";
                OutputStream out = sock.getOutputStream();
                out.write(redirectHeaders.getBytes(StandardCharsets.UTF_8));
                out.write(redirectBody);
                out.flush();
                return;
            }

            // Hash-fragment fallback HTML (implicit OAuth flow if ever used)
            String html = "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'/>"
                    + "<title>Returning to RailQuick</title></head><body style='background:#fff;margin:0'>"
                    + "<script>(function(){"
                    + "var tail=(window.location.search||'')+(window.location.hash||'');"
                    + "var target='in.railquick.app://auth-callback'+tail;"
                    + "window.location.replace(target);"
                    + "})();</script></body></html>";

            byte[] bodyBytes = html.getBytes(StandardCharsets.UTF_8);
            String headers = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n"
                    + "Content-Length: " + bodyBytes.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
            OutputStream out = sock.getOutputStream();
            out.write(headers.getBytes(StandardCharsets.UTF_8));
            out.write(bodyBytes);
            out.flush();
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        synchronized (loopbackServers) {
            for (ServerSocket s : loopbackServers) {
                try {
                    s.close();
                } catch (Exception ignored) {}
            }
            loopbackServers.clear();
        }
        authExecutor.shutdownNow();
    }
}
