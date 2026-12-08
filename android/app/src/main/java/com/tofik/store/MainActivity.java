package com.tofik.store;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ReceiptFilePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
