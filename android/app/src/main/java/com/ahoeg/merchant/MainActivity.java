package com.ahoeg.merchant;

import android.os.Bundle;
import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.view.View;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.Button;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private String mobileScript = "";
    private LinearLayout errorPanel;
    private ProgressBar loading;
    private boolean loadFailed;
    private String retryUrl;

    private boolean isOfficialUrl(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        return "https".equals(uri.getScheme()) && ("www.aho-eg.com".equals(uri.getHost()) || "aho-eg.com".equals(uri.getHost()));
    }

    private void showLoadError() {
        loadFailed = true;
        if (loading != null) loading.setVisibility(View.GONE);
        if (errorPanel != null) errorPanel.setVisibility(View.VISIBLE);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try (InputStream input = getAssets().open("portal-mobile.js")) {
            java.io.ByteArrayOutputStream output = new java.io.ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            mobileScript = output.toString(StandardCharsets.UTF_8.name());
        } catch (java.io.IOException ignored) { /* Portal remains usable without menu fitting. */ }

        WebView webView = bridge.getWebView();
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                loadFailed = false;
                if (isOfficialUrl(url)) retryUrl = url;
                if (errorPanel != null) errorPanel.setVisibility(View.GONE);
                if (loading != null) loading.setVisibility(View.VISIBLE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) showLoadError();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                super.onReceivedHttpError(view, request, response);
                if (request.isForMainFrame() && response.getStatusCode() >= 400) showLoadError();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (loading != null) loading.setVisibility(View.GONE);
                if (loadFailed) return;
                String host = Uri.parse(url).getHost();
                if ("www.aho-eg.com".equals(host) || "aho-eg.com".equals(host)) {
                    view.evaluateJavascript(mobileScript, null);
                }
            }
        });

        ViewGroup parent = (ViewGroup) webView.getParent();
        int index = parent.indexOfChild(webView);
        ViewGroup.LayoutParams previousParams = webView.getLayoutParams();
        parent.removeView(webView);
        LinearLayout shell = new LinearLayout(this);
        shell.setOrientation(LinearLayout.VERTICAL);
        parent.addView(shell, index, previousParams);
        FrameLayout content = new FrameLayout(this);
        shell.addView(content, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        content.addView(webView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        loading = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        loading.setIndeterminate(true);
        loading.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(getColor(R.color.merchant_shell_yellow)));
        content.addView(loading, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Math.round(4 * getResources().getDisplayMetrics().density), Gravity.TOP));
        errorPanel = new LinearLayout(this);
        errorPanel.setOrientation(LinearLayout.VERTICAL);
        errorPanel.setGravity(Gravity.CENTER);
        errorPanel.setPadding(24, 24, 24, 24);
        errorPanel.setBackgroundColor(getColor(R.color.merchant_shell_blue));
        TextView errorMessage = new TextView(this);
        errorMessage.setText(R.string.merchant_load_error);
        errorMessage.setTextSize(18);
        errorMessage.setGravity(Gravity.CENTER);
        errorMessage.setTextColor(getColor(R.color.merchant_shell_yellow));
        errorPanel.addView(errorMessage);
        Button retry = new Button(this);
        retry.setText(R.string.merchant_retry);
        retry.setTextColor(getColor(R.color.merchant_shell_blue));
        retry.setBackgroundTintList(android.content.res.ColorStateList.valueOf(getColor(R.color.merchant_shell_yellow)));
        retry.setOnClickListener(view -> {
            String target = isOfficialUrl(retryUrl) ? retryUrl : bridge.getConfig().getServerUrl();
            if (isOfficialUrl(target)) webView.loadUrl(target);
        });
        errorPanel.addView(retry);
        errorPanel.setVisibility(View.GONE);
        content.addView(errorPanel, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        LinearLayout navigation = new LinearLayout(this);
        navigation.setBackgroundColor(getColor(R.color.merchant_shell_blue));
        shell.addView(navigation, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Math.round(56 * getResources().getDisplayMetrics().density)));
        addNavigationButton(navigation, "‹", R.string.merchant_back, () -> goBack(webView));
        addNavigationButton(navigation, "⌂", R.string.merchant_home, () -> {
            String home = bridge.getConfig().getServerUrl();
            if (home != null) webView.loadUrl(home);
        });
        addNavigationButton(navigation, "↻", R.string.merchant_refresh, webView::reload);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { goBack(webView); }
        });
        openDeepLink(getIntent());
    }

    private boolean isDashboardLink(Uri uri) {
        return uri != null && isOfficialUrl(uri.toString()) && uri.getPath() != null && uri.getPath().startsWith("/dashboard/store");
    }

    private void openDeepLink(android.content.Intent intent) {
        if (intent == null || !android.content.Intent.ACTION_VIEW.equals(intent.getAction())) return;
        Uri uri = intent.getData();
        if (isDashboardLink(uri) && bridge != null) {
            String target = uri.toString();
            bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
        }
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        openDeepLink(intent);
    }

    private void goBack(WebView webView) {
        if (loadFailed) {
            if (webView.canGoBack()) webView.goBack();
            else moveTaskToBack(true);
            return;
        }
        // Dismiss the portal menu before leaving the current page.
        webView.evaluateJavascript("(() => { const t=document.querySelector('[aria-haspopup=menu][aria-expanded=true]'); if(t){t.click();return true;} return false; })()", result -> {
            if (!"true".equals(result)) {
                if (webView.canGoBack()) webView.goBack();
                else moveTaskToBack(true);
            }
        });
    }

    private void addNavigationButton(LinearLayout navigation, String icon, int label, Runnable action) {
        Button button = new Button(this);
        button.setText(icon);
        button.setTextSize(28);
        button.setTextColor(getColor(R.color.merchant_shell_yellow));
        button.setBackgroundColor(getColor(R.color.merchant_shell_blue));
        button.setContentDescription(getString(label));
        if (android.os.Build.VERSION.SDK_INT >= 26) button.setTooltipText(getString(label));
        button.setOnClickListener(view -> action.run());
        navigation.addView(button, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1));
    }
}
