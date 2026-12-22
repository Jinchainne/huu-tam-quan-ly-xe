package com.huutam.fleet;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.Manifest;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.EditText;

public final class MainActivity extends Activity {
    private static final String HOME_URL = "https://nhaxehuutam.vercel.app/mobile";
    private static final String HOME_HOST = "nhaxehuutam.vercel.app";

    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout errorPanel;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(33, 97, 194));
        getWindow().setNavigationBarColor(Color.rgb(243, 246, 251));
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        );
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(243, 246, 251));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(243, 246, 251));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        webView.clearCache(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        webView.setWebViewClient(new FleetWebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setProgressTintList(ColorStateList.valueOf(Color.rgb(33, 97, 194)));
        progressBar.setProgressBackgroundTintList(ColorStateList.valueOf(Color.rgb(219, 231, 247)));
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                dp(3),
                Gravity.TOP
        );
        root.addView(progressBar, progressParams);

        errorPanel = createErrorPanel();
        errorPanel.setVisibility(View.GONE);
        root.addView(errorPanel, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);
        ensureGpsConfiguration();
        webView.loadUrl(HOME_URL);
    }

    private void ensureGpsConfiguration() {
        SharedPreferences prefs = getSharedPreferences(GpsTrackingService.PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getString(GpsTrackingService.PREF_SERVER_URL, "").isEmpty()
                && !prefs.getString(GpsTrackingService.PREF_DEVICE_ID, "").isEmpty()
                && !prefs.getString(GpsTrackingService.PREF_INGEST_TOKEN, "").isEmpty()) {
            requestLocationAndStartGps();
            return;
        }

        LinearLayout fields = new LinearLayout(this);
        fields.setOrientation(LinearLayout.VERTICAL);
        fields.setPadding(dp(24), dp(8), dp(24), dp(8));
        EditText serverUrl = new EditText(this);
        serverUrl.setHint("Website Vercel, ví dụ https://...");
        EditText deviceId = new EditText(this);
        deviceId.setHint("Mã thiết bị tài xế");
        EditText ingestToken = new EditText(this);
        ingestToken.setHint("GPS ingest token");
        fields.addView(serverUrl);
        fields.addView(deviceId);
        fields.addView(ingestToken);

        new AlertDialog.Builder(this)
                .setTitle("Cấu hình định vị GPS")
                .setMessage("Nhập địa chỉ máy chủ trong mạng/VPN và Device identifier đã tạo trong Traccar.")
                .setView(fields)
                .setCancelable(true)
                .setPositiveButton("Bật định vị", (dialog, which) -> {
                    String server = serverUrl.getText().toString().trim();
                    String id = deviceId.getText().toString().trim();
                    String token = ingestToken.getText().toString().trim();
                    if (server.isEmpty() || id.isEmpty() || token.isEmpty()) return;
                    prefs.edit()
                            .putString(GpsTrackingService.PREF_SERVER_URL, server)
                            .putString(GpsTrackingService.PREF_DEVICE_ID, id)
                            .putString(GpsTrackingService.PREF_INGEST_TOKEN, token)
                            .apply();
                    requestLocationAndStartGps();
                })
                .setNegativeButton("Không phải lúc này", null)
                .show();
    }

    private void requestLocationAndStartGps() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                != android.content.pm.PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(
                    new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    },
                    4102
            );
            return;
        }
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    4103
            );
            return;
        }
        startGpsService();
    }

    private void startGpsService() {
        Intent intent = new Intent(this, GpsTrackingService.class);
        intent.setAction(GpsTrackingService.ACTION_START);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent);
        } else {
            startService(intent);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (grantResults.length == 0) return;
        boolean granted = grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
        if (requestCode == 4102 && granted) requestLocationAndStartGps();
        if (requestCode == 4103 && granted) startGpsService();
    }

    private LinearLayout createErrorPanel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setGravity(Gravity.CENTER);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(28), dp(24), dp(28), dp(24));
        panel.setBackgroundColor(Color.rgb(243, 246, 251));

        TextView title = new TextView(this);
        title.setText("Không thể kết nối");
        title.setTextColor(Color.rgb(28, 43, 60));
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        panel.addView(title);

        TextView message = new TextView(this);
        message.setText("Kiểm tra kết nối Internet rồi thử tải lại trang.");
        message.setTextColor(Color.rgb(102, 119, 141));
        message.setTextSize(14);
        message.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams messageParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        messageParams.topMargin = dp(10);
        panel.addView(message, messageParams);

        Button retry = new Button(this);
        retry.setText("Thử lại");
        retry.setOnClickListener(view -> {
            errorPanel.setVisibility(View.GONE);
            webView.reload();
        });
        LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        buttonParams.topMargin = dp(18);
        panel.addView(retry, buttonParams);
        return panel;
    }

    private void showConnectionError() {
        progressBar.setVisibility(View.GONE);
        errorPanel.setVisibility(View.VISIBLE);
    }

    private boolean openExternalLink(Uri uri) {
        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException exception) {
            return false;
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private final class FleetWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!request.isForMainFrame()) return false;
            if ("https".equals(uri.getScheme()) && HOME_HOST.equals(uri.getHost())) return false;
            if (!request.hasGesture()) return true;
            return openExternalLink(uri);
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            errorPanel.setVisibility(View.GONE);
            progressBar.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            progressBar.setVisibility(View.GONE);
        }

        @Override
        public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
        ) {
            if (request.isForMainFrame()) showConnectionError();
        }
    }
}
