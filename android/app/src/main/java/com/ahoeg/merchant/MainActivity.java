package com.ahoeg.merchant;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;
import android.view.WindowManager;

// Capacitor serves bundled screens. App plugin dispatches back and link events to the router.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
    }
}
