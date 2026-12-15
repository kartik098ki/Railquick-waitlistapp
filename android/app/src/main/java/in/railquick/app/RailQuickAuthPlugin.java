package in.railquick.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.CancellationSignal;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "RailQuickAuth")
public class RailQuickAuthPlugin extends Plugin {

    private final ExecutorService httpPool = Executors.newCachedThreadPool();

    private static String sha256Hex(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception ignored) {
            return null;
        }
    }

    @PluginMethod
    public void getGoogleIdToken(PluginCall call) {
        String clientId = call.getString("clientId", "");
        String rawNonce = call.getString("nonce", "");
        Activity activity = getActivity();
        if (activity == null || clientId.isEmpty()) {
            JSObject res = new JSObject();
            res.put("success", false);
            res.put("fallbackRequired", true);
            res.put("reason", "Missing activity or client ID");
            call.resolve(res);
            return;
        }

        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            GetGoogleIdOption.Builder optBuilder = new GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(false)
                    .setServerClientId(clientId)
                    .setAutoSelectEnabled(true);

            String hashedNonce = sha256Hex(rawNonce);
            if (hashedNonce != null) {
                optBuilder.setNonce(hashedNonce);
            }

            GetGoogleIdOption googleIdOption = optBuilder.build();

            GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(googleIdOption)
                    .build();

            credentialManager.getCredentialAsync(
                    activity,
                    request,
                    new CancellationSignal(),
                    ContextCompat.getMainExecutor(activity),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse result) {
                            Credential credential = result.getCredential();
                            if (credential instanceof CustomCredential
                                    && credential.getType().equals(
                                            GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)) {
                                try {
                                    GoogleIdTokenCredential tokenCred =
                                            GoogleIdTokenCredential.createFrom(credential.getData());
                                    JSObject out = new JSObject();
                                    out.put("success", true);
                                    out.put("idToken", tokenCred.getIdToken());
                                    call.resolve(out);
                                    return;
                                } catch (Exception ignored) {}
                            }
                            JSObject fallback = new JSObject();
                            fallback.put("success", false);
                            fallback.put("fallbackRequired", true);
                            fallback.put("reason", "Unexpected credential format");
                            call.resolve(fallback);
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            JSObject out = new JSObject();
                            out.put("success", false);
                            if (e instanceof GetCredentialCancellationException) {
                                out.put("cancelled", true);
                            } else {
                                out.put("fallbackRequired", true);
                            }
                            out.put("errorType", e.getType());
                            out.put("reason", e.getMessage() != null ? e.getMessage() : "Credential error");
                            call.resolve(out);
                        }
                    }
            );
        } catch (Exception e) {
            JSObject res = new JSObject();
            res.put("success", false);
            res.put("fallbackRequired", true);
            res.put("reason", e.getMessage() != null ? e.getMessage() : "Credential Manager unavailable");
            call.resolve(res);
        }
    }

    @PluginMethod
    public void setSystemBars(PluginCall call) {
        String topColor = call.getString("topColor", "#FFFFFF");
        String bottomColor = call.getString("bottomColor", "#FFFFFF");
        boolean darkStatusIcons = call.getBoolean("darkStatusIcons", true);
        boolean darkNavIcons = call.getBoolean("darkNavIcons", true);

        Activity activity = getActivity();
        if (activity instanceof MainActivity) {
            ((MainActivity) activity).updateSystemBars(topColor, bottomColor, darkStatusIcons, darkNavIcons);
        }
        call.resolve();
    }

    @PluginMethod
    public void openInstagram(PluginCall call) {
        String url = call.getString("url", "https://www.instagram.com/railquick/");
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        try {
            Intent appIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            appIntent.setPackage("com.instagram.android");
            appIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (appIntent.resolveActivity(activity.getPackageManager()) != null) {
                activity.startActivity(appIntent);
                call.resolve();
                return;
            }
        } catch (Exception ignored) {}

        try {
            CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .build();
            customTabsIntent.launchUrl(activity, Uri.parse(url));
        } catch (Exception e) {
            try {
                Intent webIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                webIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(webIntent);
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void openWhatsApp(PluginCall call) {
        String rawPhone = call.getString("phone", "918882779769");
        String text = call.getString("text", "");
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        String digits = rawPhone.replaceAll("[^0-9]", "");
        if (digits.length() == 10) {
            digits = "91" + digits;
        }
        String encodedText = Uri.encode(text);
        Uri waSchemeUri = Uri.parse("whatsapp://send?phone=" + digits + "&text=" + encodedText);
        Uri waWebUri = Uri.parse("https://wa.me/" + digits + "?text=" + encodedText);

        String[] packages = new String[] { "com.whatsapp", "com.whatsapp.w4b" };
        for (String pkg : packages) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, waSchemeUri);
                intent.setPackage(pkg);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (intent.resolveActivity(activity.getPackageManager()) != null) {
                    activity.startActivity(intent);
                    call.resolve();
                    return;
                }
            } catch (Exception ignored) {}
        }

        try {
            Intent genericWa = new Intent(Intent.ACTION_VIEW, waWebUri);
            genericWa.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(genericWa);
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        Activity activity = getActivity();
        if (activity == null || url.isEmpty()) {
            call.resolve();
            return;
        }
        try {
            CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .setToolbarColor(0xFF0C831F)
                    .build();
            customTabsIntent.launchUrl(activity, Uri.parse(url));
            call.resolve();
            return;
        } catch (Exception ignored) {}

        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(intent);
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void shareContent(PluginCall call) {
        String title = call.getString("title", "RailQuick Live Train Status");
        String text = call.getString("text", "");
        Activity activity = getActivity();
        if (activity == null || text.isEmpty()) {
            call.resolve();
            return;
        }
        try {
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("text/plain");
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            sendIntent.putExtra(Intent.EXTRA_TEXT, text);
            Intent chooser = Intent.createChooser(sendIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(chooser);
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void nativeHttpFetch(PluginCall call) {
        String urlStr = call.getString("url", "");
        String method = call.getString("method", "GET").toUpperCase();
        String bodyStr = call.getString("body", null);
        JSObject headersObj = call.getObject("headers");

        if (urlStr.isEmpty()) {
            call.reject("Missing URL");
            return;
        }

        httpPool.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod(method);
                conn.setConnectTimeout(7500);
                conn.setReadTimeout(9500);
                conn.setUseCaches(false);
                conn.setDoInput(true);

                if (headersObj != null) {
                    Iterator<String> keys = headersObj.keys();
                    while (keys.hasNext()) {
                        String key = keys.next();
                        String val = headersObj.getString(key);
                        if (val != null) {
                            conn.setRequestProperty(key, val);
                        }
                    }
                }

                if (bodyStr != null && !bodyStr.isEmpty()
                        && ("POST".equals(method) || "PUT".equals(method) || "PATCH".equals(method))) {
                    conn.setDoOutput(true);
                    try (OutputStream os = conn.getOutputStream()) {
                        os.write(bodyStr.getBytes(StandardCharsets.UTF_8));
                    }
                }

                int status = conn.getResponseCode();
                InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                StringBuilder sb = new StringBuilder();
                if (stream != null) {
                    try (BufferedReader br = new BufferedReader(
                            new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            sb.append(line).append('\n');
                        }
                    }
                }

                JSObject res = new JSObject();
                res.put("status", status);
                res.put("body", sb.toString().trim());
                res.put("contentType", conn.getContentType() != null ? conn.getContentType() : "application/json");
                call.resolve(res);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Native HTTP error");
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }
}
