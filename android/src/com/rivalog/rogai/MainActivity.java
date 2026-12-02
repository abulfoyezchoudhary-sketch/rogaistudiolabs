package com.rivalog.rogai;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int REQ_CAMERA = 1001;
    private static final int REQ_GALLERY = 1002;
    private static final int REQ_PDF = 1003;
    private static final int REQ_PERM_CAMERA = 2001;
    private static final int MAX_PAGES = 20;
    private static final String BASE_ORIGIN = "https://rog-aistudio-labs.pages.dev/";
    private static final String PREFS_NAME = "rogai_private_prefs";
    private static final String KEY_SESSION_TOKEN = "session_token";

    private WebView webView;
    private String pendingOAuthCode = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        if (w != null) {
            w.setStatusBarColor(Color.parseColor("#0B0F12"));
            w.setNavigationBarColor(Color.parseColor("#0B0F12"));
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0B0F12"));
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null) {
                    String scheme = uri.getScheme();
                    if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, uri));
                            return true;
                        } catch (Exception ignored) {}
                    }
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (pendingOAuthCode != null) {
                    deliverOAuthCode(pendingOAuthCode);
                    pendingOAuthCode = null;
                }
            }
        });

        handleDeepLinkIntent(getIntent());

        String html = readAssetText("app.html");
        webView.loadDataWithBaseURL(BASE_ORIGIN, html, "text/html", "UTF-8", null);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleDeepLinkIntent(intent);
    }

    private void handleDeepLinkIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if ("rogai".equalsIgnoreCase(data.getScheme()) && "auth".equalsIgnoreCase(data.getHost())) {
            String code = data.getQueryParameter("code");
            if (code != null && code.length() >= 16) {
                if (webView != null) {
                    deliverOAuthCode(code);
                } else {
                    pendingOAuthCode = code;
                }
            }
        }
    }

    private void deliverOAuthCode(String code) {
        String safe = code.replace("'", "");
        webView.post(() -> webView.evaluateJavascript("window.onNativeOAuthCode && window.onNativeOAuthCode('" + safe + "');", null));
    }

    private String readAssetText(String name) {
        try (InputStream is = getAssets().open(name)) {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = is.read(buf)) != -1) baos.write(buf, 0, n);
            return new String(baos.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "<html><body style='background:#0b0f12;color:#fff;padding:24px;'>Failed to load rivalogaichat UI.</body></html>";
        }
    }

    private class AndroidBridge {
        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Unable to open browser", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void saveSessionToken(String token) {
            SharedPreferences sp = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            sp.edit().putString(KEY_SESSION_TOKEN, token == null ? "" : token).apply();
        }

        @JavascriptInterface
        public String getSessionToken() {
            SharedPreferences sp = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            return sp.getString(KEY_SESSION_TOKEN, "");
        }

        @JavascriptInterface
        public void clearSessionToken() {
            SharedPreferences sp = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            sp.edit().remove(KEY_SESSION_TOKEN).apply();
        }

        @JavascriptInterface
        public void openCamera() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                        checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PERM_CAMERA);
                    return;
                }
                launchCameraIntent();
            });
        }

        @JavascriptInterface
        public void openGallery() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.setType("image/*");
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(Intent.createChooser(intent, "Select Photos (up to 20)"), REQ_GALLERY);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Unable to open photo picker", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void openPdfPicker() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.setType("application/pdf");
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(intent, REQ_PDF);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Unable to open PDF picker", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void copyText(String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("rivalogaichat", text));
                } catch (Exception ignored) {}
            });
        }
    }

    private void launchCameraIntent() {
        try {
            startActivityForResult(new Intent(MediaStore.ACTION_IMAGE_CAPTURE), REQ_CAMERA);
        } catch (Exception e) {
            Toast.makeText(this, "No camera app available", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERM_CAMERA && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            launchCameraIntent();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null) return;

        if (requestCode == REQ_CAMERA) {
            Bundle extras = data.getExtras();
            if (extras != null && extras.get("data") instanceof Bitmap) {
                sendBitmapToWeb((Bitmap) extras.get("data"), "Camera Scan");
            }
        } else if (requestCode == REQ_GALLERY) {
            if (data.getClipData() != null) {
                ClipData cd = data.getClipData();
                int count = Math.min(cd.getItemCount(), MAX_PAGES);
                for (int i = 0; i < count; i++) {
                    loadUriImageToWeb(cd.getItemAt(i).getUri(), "Photo " + (i + 1));
                }
            } else if (data.getData() != null) {
                loadUriImageToWeb(data.getData(), "Uploaded Photo");
            }
        } else if (requestCode == REQ_PDF && data.getData() != null) {
            renderPdfPagesToWeb(data.getData());
        }
    }

    private void loadUriImageToWeb(Uri uri, String label) {
        if (uri == null) return;
        try (InputStream is = getContentResolver().openInputStream(uri)) {
            Bitmap bmp = BitmapFactory.decodeStream(is);
            if (bmp != null) sendBitmapToWeb(bmp, label);
        } catch (Exception ignored) {}
    }

    // Native Android PdfRenderer: converts up to 20 PDF pages into crisp JPEG pages for Vision OCR
    private void renderPdfPagesToWeb(Uri pdfUri) {
        new Thread(() -> {
            try (ParcelFileDescriptor pfd = getContentResolver().openFileDescriptor(pdfUri, "r")) {
                if (pfd == null) return;
                PdfRenderer renderer = new PdfRenderer(pfd);
                int total = Math.min(renderer.getPageCount(), MAX_PAGES);
                for (int i = 0; i < total; i++) {
                    PdfRenderer.Page page = renderer.openPage(i);
                    int w = Math.min(1200, Math.max(800, page.getWidth() * 2));
                    int h = Math.round((float) page.getHeight() * w / Math.max(1, page.getWidth()));
                    Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                    bmp.eraseColor(Color.WHITE);
                    page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                    page.close();
                    sendBitmapToWeb(bmp, "PDF Page " + (i + 1));
                    bmp.recycle();
                }
                renderer.close();
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not read PDF document", Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void sendBitmapToWeb(Bitmap src, String label) {
        if (src == null) return;
        int maxDim = 1200;
        int w = src.getWidth();
        int h = src.getHeight();
        Bitmap scaled = src;
        if (w > maxDim || h > maxDim) {
            float ratio = Math.min((float) maxDim / w, (float) maxDim / h);
            scaled = Bitmap.createScaledBitmap(src, Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)), true);
        }
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        scaled.compress(Bitmap.CompressFormat.JPEG, 85, baos);
        String b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
        String dataUrl = "data:image/jpeg;base64," + b64;
        String safeLabel = label.replace("'", "");
        String js = "window.onNativePhotoCaptured && window.onNativePhotoCaptured('" + dataUrl + "','" + safeLabel + "');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript("window.handleAndroidBack ? window.handleAndroidBack() : false", value -> {
                if (!"true".equals(value)) runOnUiThread(MainActivity.super::onBackPressed);
            });
        } else {
            super.onBackPressed();
        }
    }
}
