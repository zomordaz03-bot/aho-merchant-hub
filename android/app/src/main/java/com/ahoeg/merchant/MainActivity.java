package com.ahoeg.merchant;

import android.os.Bundle;
import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.Button;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private String mobileScript = "";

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
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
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
        shell.addView(webView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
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
    }

    private void goBack(WebView webView) {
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
