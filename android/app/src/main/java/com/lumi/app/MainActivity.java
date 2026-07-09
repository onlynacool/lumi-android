package com.lumi.app;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(LumiAudioPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
