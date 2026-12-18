package android.app;
import android.content.*;
import android.os.Bundle;
import android.view.*;
public class Activity extends Context {
    protected void onCreate(Bundle b) {}
    protected void onResume() {}
    protected void onPause() {}
    protected void onNewIntent(Intent i) {}
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {}
    public void onBackPressed() {}
    public final boolean requestWindowFeature(int f) { return true; }
    public Window getWindow() { return null; }
    public Intent getIntent() { return null; }
    public void setIntent(Intent i) {}
    public void setContentView(View v) {}
    public void addContentView(View v, ViewGroup.LayoutParams p) {}
    public void finish() {}
    public void overridePendingTransition(int enter, int exit) {}
    public void startActivity(Intent i) {}
    public void startActivityForResult(Intent i, int code) {}
    public final void requestPermissions(String[] perms, int code) {}
    public int checkSelfPermission(String p) { return 0; }
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {}
    public final void runOnUiThread(Runnable r) {}
    public Object getSystemService(String name) { return null; }
    public android.window.OnBackInvokedDispatcher getOnBackInvokedDispatcher() { return null; }
}
