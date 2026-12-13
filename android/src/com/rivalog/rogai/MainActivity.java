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
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int REQ_CAMERA = 1001;
    private static final int REQ_GALLERY = 1002;
    private static final int REQ_PDF = 1003;
    private static final int REQ_SPEECH_INTENT = 1004;
    private static final int REQ_PERM_CAMERA = 2001;
    private static final int REQ_PERM_AUDIO = 2002;
    private static final int MAX_PAGES = 20;
    private static final String BASE_ORIGIN = "https://rog-aistudio-labs.pages.dev";
    private static final String BASE_ORIGIN_SLASH = "https://rog-aistudio-labs.pages.dev/";
    private static final String PREFS_NAME = "rogai_private_prefs";
    private static final String KEY_SESSION_TOKEN = "session_token";

    private WebView webView;
    private String pendingOAuthCode = null;

    // Native Speech-to-Text & Text-to-Speech for Mic Dictation & Live Voice Call
    private SpeechRecognizer speechRecognizer;
    private TextToSpeech textToSpeech;
    private boolean ttsReady = false;
    private String pendingSpeechLang = "en-IN";
    private String pendingSpeechMode = "dictation";
    private String activeSpeechMode = "dictation";
    private volatile boolean bargeInActive = false;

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
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    try {
                        request.grant(request.getResources());
                    } catch (Exception ignored) {}
                });
            }
        });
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

        initTextToSpeech();
        handleDeepLinkIntent(getIntent());

        String html = readAssetText("app.html");
        webView.loadDataWithBaseURL(BASE_ORIGIN_SLASH, html, "text/html", "UTF-8", null);
    }

    private void initTextToSpeech() {
        try {
            textToSpeech = new TextToSpeech(this, status -> {
                if (status == TextToSpeech.SUCCESS) {
                    ttsReady = true;
                    try {
                        textToSpeech.setLanguage(Locale.US);
                        textToSpeech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override
                            public void onStart(String utteranceId) {}

                            @Override
                            public void onDone(String utteranceId) {
                                stopBargeInMonitor();
                                callJs("window.onNativeTtsDone && window.onNativeTtsDone();");
                            }

                            @Override
                            public void onError(String utteranceId) {
                                callJs("window.onNativeTtsDone && window.onNativeTtsDone();");
                            }
                        });
                    } catch (Exception ignored) {}
                }
            });
        } catch (Exception ignored) {}
    }


    private void stopBargeInMonitor() {
        bargeInActive = false;
    }

    private void startBargeInMonitor() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        stopBargeInMonitor();
        bargeInActive = true;
        new Thread(() -> {
            AudioRecord rec = null;
            try {
                int sampleRate = 16000;
                int minBuf = AudioRecord.getMinBufferSize(sampleRate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                if (minBuf <= 0) return;
                rec = new AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION, sampleRate,
                        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(minBuf, 2048));
                if (rec.getState() != AudioRecord.STATE_INITIALIZED) return;
                rec.startRecording();
                short[] buf = new short[1024];
                long startMs = System.currentTimeMillis();
                int loudFrames = 0;
                while (bargeInActive) {
                    int n = rec.read(buf, 0, buf.length);
                    if (n <= 0) continue;
                    if (System.currentTimeMillis() - startMs < 750) continue; // brief grace window
                    long sumSq = 0;
                    for (int i = 0; i < n; i++) sumSq += (long) buf[i] * buf[i];
                    double rms = Math.sqrt((double) sumSq / n);
                    if (rms > 2400.0) {
                        loudFrames++;
                        if (loudFrames >= 4) {
                            bargeInActive = false;
                            runOnUiThread(() -> {
                                try { stopBargeInMonitor();
                    if (textToSpeech != null) textToSpeech.stop(); } catch (Exception ignored) {}
                                callJs("window.onNativeBargeIn && window.onNativeBargeIn();");
                            });
                            break;
                        }
                    } else {
                        loudFrames = Math.max(0, loudFrames - 1);
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (rec != null) {
                    try { rec.stop(); } catch (Exception ignored) {}
                    try { rec.release(); } catch (Exception ignored) {}
                }
            }
        }).start();
    }

    @Override
    protected void onDestroy() {
        try {
            if (speechRecognizer != null) {
                speechRecognizer.destroy();
                speechRecognizer = null;
            }
        } catch (Exception ignored) {}
        try {
            if (textToSpeech != null) {
                textToSpeech.stop();
                textToSpeech.shutdown();
                textToSpeech = null;
            }
        } catch (Exception ignored) {}
        super.onDestroy();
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
        callJs("window.onNativeOAuthCode && window.onNativeOAuthCode('" + safe + "');");
    }

    private void callJs(String js) {
        if (webView != null) {
            webView.post(() -> {
                try {
                    webView.evaluateJavascript(js, null);
                } catch (Exception ignored) {}
            });
        }
    }

    private static String toBase64(String text) {
        if (text == null) return "";
        return Base64.encodeToString(text.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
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

    private void startNativeSpeechInternal(String langCode, String mode) {
        activeSpeechMode = mode != null ? mode : "dictation";
        String resolvedLang = (langCode == null || langCode.isEmpty() || "auto".equals(langCode) || "hinglish".equals(langCode))
                ? "en-IN" : langCode;

        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            // Fallback to system Google Voice Input dialog
            try {
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, resolvedLang);
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak to ROGai...");
                startActivityForResult(intent, REQ_SPEECH_INTENT);
            } catch (Exception e) {
                callJs("window.onNativeSpeechError && window.onNativeSpeechError('Speech recognition is not available on this device.');");
            }
            return;
        }

        try {
            if (speechRecognizer != null) {
                speechRecognizer.destroy();
                speechRecognizer = null;
            }
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    callJs("window.onNativeSpeechState && window.onNativeSpeechState('listening');");
                }

                @Override
                public void onBeginningOfSpeech() {}

                @Override
                public void onRmsChanged(float rmsdB) {
                    callJs("window.onNativeSpeechRms && window.onNativeSpeechRms(" + rmsdB + ");");
                }

                @Override
                public void onBufferReceived(byte[] buffer) {}

                @Override
                public void onEndOfSpeech() {}

                @Override
                public void onError(int error) {
                    String msg = "Speech error (" + error + ")";
                    if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                        msg = "no-speech";
                    } else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                        msg = "Microphone permission required";
                    } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                        msg = "Network error during speech recognition";
                    }
                    callJs("window.onNativeSpeechError && window.onNativeSpeechError('" + msg.replace("'", "") + "');");
                }

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> matches = results != null
                            ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
                    String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                    callJs("window.onNativeSpeechResult && window.onNativeSpeechResult('" + toBase64(text) + "', true, '" + activeSpeechMode.replace("'", "") + "');");
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    ArrayList<String> matches = partialResults != null
                            ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
                    String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                    if (!text.isEmpty()) {
                        callJs("window.onNativeSpeechResult && window.onNativeSpeechResult('" + toBase64(text) + "', false, '" + activeSpeechMode.replace("'", "") + "');");
                    }
                }

                @Override
                public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, resolvedLang);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            speechRecognizer.startListening(intent);
        } catch (Exception e) {
            callJs("window.onNativeSpeechError && window.onNativeSpeechError('Could not start microphone.');");
        }
    }

    private class AndroidBridge {
        // Native HTTPS bridge: eliminates Android WebView "Origin: null" HTTP 403 errors
        @JavascriptInterface
        public void nativeApiRequest(final String requestId, final String path, final String method, final String jsonBody, final String bearerToken) {
            new Thread(() -> {
                HttpURLConnection conn = null;
                int status = 0;
                String respBody = "";
                try {
                    String safePath = (path != null && path.startsWith("/")) ? path : "/api/chat";
                    URL url = new URL(BASE_ORIGIN + safePath);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod(method != null && !method.isEmpty() ? method : "POST");
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(95000);
                    conn.setRequestProperty("Origin", BASE_ORIGIN);
                    conn.setRequestProperty("Referer", BASE_ORIGIN_SLASH);
                    conn.setRequestProperty("Accept", "application/json");
                    conn.setRequestProperty("User-Agent", "ROGai-Android/3.0");
                    if (bearerToken != null && !bearerToken.isEmpty()) {
                        conn.setRequestProperty("Authorization", "Bearer " + bearerToken);
                    }
                    if ("POST".equalsIgnoreCase(method) || "PATCH".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
                        conn.setDoOutput(true);
                        conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                        byte[] payload = (jsonBody != null ? jsonBody : "{}").getBytes(StandardCharsets.UTF_8);
                        try (OutputStream os = conn.getOutputStream()) {
                            os.write(payload);
                        }
                    }
                    status = conn.getResponseCode();
                    InputStream stream = (status >= 200 && status < 400) ? conn.getInputStream() : conn.getErrorStream();
                    if (stream != null) {
                        ByteArrayOutputStream baos = new ByteArrayOutputStream();
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = stream.read(buf)) != -1) baos.write(buf, 0, n);
                        stream.close();
                        respBody = new String(baos.toByteArray(), StandardCharsets.UTF_8);
                    }
                } catch (Exception e) {
                    status = 0;
                    String msg = (e.getMessage() != null ? e.getMessage() : "Network error").replace("\"", "'");
                    respBody = "{\"error\":\"Connection failed: " + msg + "\"}";
                } finally {
                    if (conn != null) conn.disconnect();
                }
                final int finalStatus = status;
                final String b64Body = toBase64(respBody);
                final String safeId = (requestId != null ? requestId : "").replace("'", "");
                callJs("window.__onNativeApiResponse && window.__onNativeApiResponse('" + safeId + "'," + finalStatus + ",'" + b64Body + "');");
            }).start();
        }

        @JavascriptInterface
        public void startSpeechRecognition(final String langCode, final String mode) {
            runOnUiThread(() -> {
                pendingSpeechLang = langCode != null ? langCode : "en-IN";
                pendingSpeechMode = mode != null ? mode : "dictation";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                        checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_PERM_AUDIO);
                    return;
                }
                startNativeSpeechInternal(pendingSpeechLang, pendingSpeechMode);
            });
        }

        @JavascriptInterface
        public void stopSpeechRecognition() {
            runOnUiThread(() -> {
                try {
                    if (speechRecognizer != null) {
                        speechRecognizer.stopListening();
                        speechRecognizer.cancel();
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void speakText(final String text, final String langCode) {
            runOnUiThread(() -> {
                if (!ttsReady || textToSpeech == null || text == null || text.trim().isEmpty()) {
                    callJs("window.onNativeTtsDone && window.onNativeTtsDone();");
                    return;
                }
                try {
                    String tag = (langCode == null || langCode.isEmpty() || "auto".equals(langCode)) ? "en-IN" : langCode;
                    if ("hinglish".equalsIgnoreCase(tag)) tag = "en-IN";
                    Locale loc = Locale.forLanguageTag(tag);
                    int langRes = textToSpeech.setLanguage(loc);
                    if (langRes == TextToSpeech.LANG_MISSING_DATA || langRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                        textToSpeech.setLanguage(Locale.US);
                    }
                    textToSpeech.setSpeechRate(1.03f);
                    Bundle params = new Bundle();
                    textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, params, "rogai_live_" + System.currentTimeMillis());
                    startBargeInMonitor();
                } catch (Exception e) {
                    callJs("window.onNativeTtsDone && window.onNativeTtsDone();");
                }
            });
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                try {
                    stopBargeInMonitor();
                    if (textToSpeech != null) textToSpeech.stop();
                } catch (Exception ignored) {}
            });
        }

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
                    startActivityForResult(Intent.createChooser(intent, "Select Images"), REQ_GALLERY);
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
                    Toast.makeText(MainActivity.this, "Unable to open file picker", Toast.LENGTH_SHORT).show();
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
        } else if (requestCode == REQ_PERM_AUDIO) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startNativeSpeechInternal(pendingSpeechLang, pendingSpeechMode);
            } else {
                callJs("window.onNativeSpeechError && window.onNativeSpeechError('Microphone permission denied.');");
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null) {
            if (requestCode == REQ_SPEECH_INTENT) {
                callJs("window.onNativeSpeechError && window.onNativeSpeechError('no-speech');");
            }
            return;
        }

        if (requestCode == REQ_SPEECH_INTENT) {
            ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
            callJs("window.onNativeSpeechResult && window.onNativeSpeechResult('" + toBase64(text) + "', true, '" + activeSpeechMode.replace("'", "") + "');");
        } else if (requestCode == REQ_CAMERA) {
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
                    sendBitmapToWeb(bmp, "Document Page " + (i + 1));
                    bmp.recycle();
                }
                renderer.close();
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not read file", Toast.LENGTH_SHORT).show());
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
        callJs(js);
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
