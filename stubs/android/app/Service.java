package android.app;
public abstract class Service extends android.content.Context {
    public Object getSystemService(String name) { return null; }
    public void onDestroy() {}
}
