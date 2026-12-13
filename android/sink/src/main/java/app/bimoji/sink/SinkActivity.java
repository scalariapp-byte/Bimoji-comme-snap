package app.bimoji.sink;

import android.app.Activity;
import android.content.Context;
import android.graphics.BitmapFactory;
import android.os.Bundle;
import android.util.Log;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputConnectionWrapper;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;

public class SinkActivity extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(0, 120, 0, 0);
        ImageView img = new ImageView(this);
        EditText et = new EditText(this) {
            @Override public InputConnection onCreateInputConnection(EditorInfo info) {
                InputConnection ic = super.onCreateInputConnection(info);
                info.contentMimeTypes = new String[]{"image/png", "image/gif"};
                return new InputConnectionWrapper(ic, false) {
                    @Override public boolean commitContent(android.view.inputmethod.InputContentInfo c, int flags, Bundle opts) {
                        try {
                            if ((flags & InputConnection.INPUT_CONTENT_GRANT_READ_URI_PERMISSION) != 0) c.requestPermission();
                            img.setImageBitmap(BitmapFactory.decodeStream(getContentResolver().openInputStream(c.getContentUri())));
                            Log.i("BimojiSink", "RECU " + c.getContentUri());
                            return true;
                        } catch (Exception e) { Log.e("BimojiSink", "ECHEC", e); return false; }
                    }
                };
            }
        };
        et.setHint("message");
        l.addView(et);
        l.addView(img, new LinearLayout.LayoutParams(600, 600));
        setContentView(l);
        et.requestFocus();
    }
}
