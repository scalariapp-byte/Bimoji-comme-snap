package app.bimoji;

import android.content.Context;
import android.graphics.Bitmap;
import android.inputmethodservice.InputMethodService;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputMethodManager;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import app.bimoji.engine.Ranker.Recipe;

/**
 * Clavier Bimoji : un clavier AZERTY complet + un bandeau de stickers au-dessus.
 * À chaque frappe, le texte avant le curseur est analysé SUR L'APPAREIL (l'app n'a pas
 * la permission Internet) et les stickers adaptés apparaissent. Un tap les insère
 * dans l'app de chat ouverte.
 */
public final class BimojiIME extends InputMethodService {
    private static final String[] ROWS_LETTERS = {"azertyuiop", "qsdfghjklm", "wxcvbn'"};
    private static final String[] ROWS_SYMBOLS = {"1234567890", "@#€&_-()/:", "éèàçù\"!?"};
    private static final String ACCENTS_FROM = "eacuio", ACCENTS_TO = "éàçùîô";

    private Store store;
    private Renderer renderer;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private int generation;

    private LinearLayout strip, keys, drawerGrid;
    private ScrollView drawer;
    private TextView friendChip, drawerBtn;
    private final List<TextView> letterKeys = new ArrayList<>();
    private boolean symbols, shift, capsLock;
    private long lastShiftTap;

    @Override public void onCreate() {
        super.onCreate();
        store = Store.get(this);
        renderer = new Renderer(this);
    }

    @Override public void onDestroy() { worker.shutdownNow(); super.onDestroy(); }

    // ---------------------------------------------------------------- vue
    @Override public View onCreateInputView() {
        Context c = this;
        LinearLayout root = new LinearLayout(c);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Ui.BG);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, ins) -> {
                android.graphics.Insets nav = ins.getInsets(WindowInsets.Type.navigationBars());
                v.setPadding(0, 0, 0, nav.bottom);
                return ins;
            });
        }

        LinearLayout bar = new LinearLayout(c);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(Ui.dp(c, 4), Ui.dp(c, 4), Ui.dp(c, 4), Ui.dp(c, 2));
        drawerBtn = chip("🙂", v -> toggleDrawer());
        drawerBtn.setContentDescription("Tous les Bimoji");
        bar.addView(drawerBtn);
        friendChip = chip("", v -> cycleFriend());
        bar.addView(friendChip);
        HorizontalScrollView hs = new HorizontalScrollView(c);
        hs.setHorizontalScrollBarEnabled(false);
        strip = new LinearLayout(c);
        strip.setOrientation(LinearLayout.HORIZONTAL);
        strip.setGravity(Gravity.CENTER_VERTICAL);
        hs.addView(strip);
        bar.addView(hs, new LinearLayout.LayoutParams(0, Ui.dp(c, 64), 1));
        root.addView(bar);

        FrameLayout body = new FrameLayout(c);
        keys = new LinearLayout(c);
        keys.setOrientation(LinearLayout.VERTICAL);
        keys.setPadding(Ui.dp(c, 3), 0, Ui.dp(c, 3), Ui.dp(c, 4));
        body.addView(keys, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        drawer = new ScrollView(c);
        drawerGrid = new LinearLayout(c);
        drawerGrid.setOrientation(LinearLayout.VERTICAL);
        drawerGrid.setPadding(Ui.dp(c, 4), 0, Ui.dp(c, 4), Ui.dp(c, 4));
        drawer.addView(drawerGrid);
        drawer.setVisibility(View.GONE);
        body.addView(drawer, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(body, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(c, 4 * 54 + 8)));

        buildKeys();
        updateFriendChip();
        return root;
    }

    private TextView chip(String label, View.OnClickListener l) {
        TextView t = new TextView(this);
        t.setText(label);
        t.setTextColor(Ui.TEXT);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        t.setGravity(Gravity.CENTER);
        t.setMinWidth(Ui.dp(this, 44));
        t.setPadding(Ui.dp(this, 8), 0, Ui.dp(this, 8), 0);
        t.setBackground(Ui.pressable(this, Ui.SPECIAL, Ui.KEY_DOWN));
        t.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, Ui.dp(this, 48));
        lp.setMargins(0, 0, Ui.dp(this, 4), 0);
        t.setLayoutParams(lp);
        return t;
    }

    // ---------------------------------------------------------------- clavier
    private void buildKeys() {
        keys.removeAllViews();
        letterKeys.clear();
        String[] rows = symbols ? ROWS_SYMBOLS : ROWS_LETTERS;
        for (int r = 0; r < rows.length; r++) {
            LinearLayout row = row();
            if (r == 2) row.addView(special(symbols ? "" : "⇧", 1.5f, v -> onShift(), null));
            for (char ch : rows[r].toCharArray()) row.addView(letter(ch));
            if (r == 2) row.addView(backspace());
            keys.addView(row);
        }
        LinearLayout last = row();
        last.addView(special(symbols ? "ABC" : "?123", 1.5f, v -> { symbols = !symbols; buildKeys(); }, null));
        last.addView(special("🌐", 1f, v -> switchKeyboard(), v -> { pickKeyboard(); return true; }));
        last.addView(letter(','));
        TextView space = special("espace", 4f, v -> commit(" "), v -> { pickKeyboard(); return true; });
        last.addView(space);
        last.addView(letter('.'));
        last.addView(special("⏎", 1.5f, v -> enter(), null));
        keys.addView(last);
        updateShiftLabels();
    }

    private LinearLayout row() {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        return row;
    }

    private TextView key(String label, float weight, int bg) {
        TextView k = new TextView(this);
        k.setText(label);
        k.setGravity(Gravity.CENTER);
        k.setTextColor(Ui.TEXT);
        k.setTextSize(TypedValue.COMPLEX_UNIT_SP, label.length() > 2 ? 14 : 20);
        k.setBackground(Ui.pressable(this, bg, Ui.KEY_DOWN));
        k.setSoundEffectsEnabled(true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, weight);
        int m = Ui.dp(this, 2.5f);
        lp.setMargins(m, m, m, m);
        k.setLayoutParams(lp);
        return k;
    }

    private TextView letter(char ch) {
        TextView k = key(String.valueOf(ch), 1f, Ui.KEY);
        k.setTag(ch);
        if (Character.isLetter(ch)) letterKeys.add(k);
        k.setOnClickListener(v -> {
            tap(v);
            String s = String.valueOf(ch);
            commit(shift && Character.isLetter(ch) ? s.toUpperCase() : s);
            if (shift && !capsLock) { shift = false; updateShiftLabels(); }
        });
        int i = ACCENTS_FROM.indexOf(ch);
        if (i >= 0) k.setOnLongClickListener(v -> { // appui long : é à ç ù î ô
            String s = String.valueOf(ACCENTS_TO.charAt(i));
            commit(shift ? s.toUpperCase() : s);
            if (shift && !capsLock) { shift = false; updateShiftLabels(); }
            return true;
        });
        return k;
    }

    private TextView special(String label, float weight, View.OnClickListener click, View.OnLongClickListener longClick) {
        TextView k = key(label, weight, Ui.SPECIAL);
        k.setOnClickListener(v -> { tap(v); click.onClick(v); });
        if (longClick != null) k.setOnLongClickListener(longClick);
        return k;
    }

    private final Runnable repeatDelete = new Runnable() {
        @Override public void run() { deleteOne(); ui.postDelayed(this, 50); }
    };

    private TextView backspace() {
        TextView k = key("⌫", 1.5f, Ui.SPECIAL);
        k.setOnTouchListener((v, e) -> {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    v.setPressed(true); tap(v); deleteOne(); ui.postDelayed(repeatDelete, 400); return true;
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    v.setPressed(false); ui.removeCallbacks(repeatDelete); return true;
            }
            return false;
        });
        return k;
    }

    private void tap(View v) { v.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }

    private void onShift() {
        long now = System.currentTimeMillis();
        if (capsLock) { capsLock = false; shift = false; }
        else if (shift && now - lastShiftTap < 350) capsLock = true;
        else shift = !shift;
        lastShiftTap = now;
        updateShiftLabels();
    }

    private void updateShiftLabels() {
        for (TextView k : letterKeys) {
            String s = String.valueOf((char) (Character) k.getTag());
            k.setText(shift ? s.toUpperCase() : s);
        }
    }

    private void autoShift() {
        if (capsLock || symbols || keys == null) return;
        InputConnection ic = getCurrentInputConnection();
        EditorInfo info = getCurrentInputEditorInfo();
        boolean want = ic != null && info != null && info.inputType != 0 && ic.getCursorCapsMode(info.inputType) != 0;
        if (want != shift) { shift = want; updateShiftLabels(); }
    }

    private void commit(String s) {
        InputConnection ic = getCurrentInputConnection();
        if (ic != null) ic.commitText(s, 1);
    }

    private void deleteOne() {
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DEL));
        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DEL));
    }

    private void enter() {
        InputConnection ic = getCurrentInputConnection();
        EditorInfo info = getCurrentInputEditorInfo();
        if (ic == null) return;
        int action = info == null ? EditorInfo.IME_ACTION_NONE : info.imeOptions & EditorInfo.IME_MASK_ACTION;
        boolean noEnterAction = info != null && (info.imeOptions & EditorInfo.IME_FLAG_NO_ENTER_ACTION) != 0;
        if (!noEnterAction && action != EditorInfo.IME_ACTION_NONE && action != EditorInfo.IME_ACTION_UNSPECIFIED) ic.performEditorAction(action);
        else commit("\n");
    }

    private void switchKeyboard() {
        if (Build.VERSION.SDK_INT >= 28 && switchToNextInputMethod(false)) return;
        pickKeyboard();
    }

    private void pickKeyboard() {
        InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (imm != null) imm.showInputMethodPicker();
    }

    // ---------------------------------------------------------------- cycle de vie de la saisie
    @Override public void onStartInputView(EditorInfo info, boolean restarting) {
        super.onStartInputView(info, restarting);
        symbols = false; capsLock = false; shift = false;
        if (keys != null) { buildKeys(); showDrawer(false); updateFriendChip(); }
        autoShift();
        refresh();
    }

    @Override public void onUpdateSelection(int oldSelStart, int oldSelEnd, int newSelStart, int newSelEnd, int candStart, int candEnd) {
        super.onUpdateSelection(oldSelStart, oldSelEnd, newSelStart, newSelEnd, candStart, candEnd);
        autoShift();
        ui.removeCallbacks(refreshTask);
        ui.postDelayed(refreshTask, 60);
    }

    private final Runnable refreshTask = this::refresh;

    private boolean isPassword(EditorInfo info) {
        if (info == null) return false;
        int cls = info.inputType & InputType.TYPE_MASK_CLASS, v = info.inputType & InputType.TYPE_MASK_VARIATION;
        if (cls == InputType.TYPE_CLASS_NUMBER) return v == InputType.TYPE_NUMBER_VARIATION_PASSWORD;
        return cls == InputType.TYPE_CLASS_TEXT && (v == InputType.TYPE_TEXT_VARIATION_PASSWORD
                || v == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD || v == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD);
    }

    /** Lit le texte avant le curseur, l'analyse en tâche de fond, affiche les suggestions. */
    private void refresh() {
        if (strip == null) return;
        InputConnection ic = getCurrentInputConnection();
        EditorInfo info = getCurrentInputEditorInfo();
        if (ic == null || isPassword(info)) { showSuggestions(new ArrayList<>(), new ArrayList<>()); return; }
        CharSequence before = ic.getTextBeforeCursor(300, 0);
        final String text = before == null ? "" : before.toString();
        final int gen = ++generation;
        final int px = Ui.dp(this, 58);
        worker.execute(() -> {
            List<Recipe> list = store.ranker.rank(store.nlp.analyze(text).intents, store.context(), true, store.activeFriend() != null, 10);
            List<Bitmap> bmps = new ArrayList<>();
            for (Recipe r : list) bmps.add(renderer.thumb(r, px));
            ui.post(() -> { if (gen == generation) showSuggestions(list, bmps); });
        });
    }

    private void showSuggestions(List<Recipe> list, List<Bitmap> bmps) {
        strip.removeAllViews();
        if (list.isEmpty()) {
            TextView hint = new TextView(this);
            hint.setText("Tape « mdr », « j'ai faim », « bonne nuit »…");
            hint.setTextColor(Ui.MUTED);
            hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            hint.setPadding(Ui.dp(this, 8), 0, 0, 0);
            strip.addView(hint);
            return;
        }
        for (int i = 0; i < list.size(); i++) strip.addView(stickerView(list.get(i), bmps.get(i), Ui.dp(this, 58)));
    }

    private ImageView stickerView(Recipe r, Bitmap b, int h) {
        ImageView iv = new ImageView(this);
        iv.setImageBitmap(b);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setContentDescription(r.caption != null ? r.caption : "Bimoji");
        iv.setBackground(Ui.pressable(this, 0x00000000, Ui.KEY_DOWN));
        int pad = Ui.dp(this, 2);
        iv.setPadding(pad, pad, pad, pad);
        int w = r.isDuo() ? h * 2 : h;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(w + 2 * pad, h + 2 * pad);
        lp.setMargins(Ui.dp(this, 2), 0, Ui.dp(this, 2), 0);
        iv.setLayoutParams(lp);
        iv.setOnClickListener(v -> { tap(v); send(r); });
        return iv;
    }

    private void send(Recipe r) {
        final EditorInfo info = getCurrentInputEditorInfo();
        worker.execute(() -> {
            try {
                File f = renderer.toFile(r);
                ui.post(() -> {
                    String msg = Sender.send(this, StickerProvider.uriFor(f), info, getCurrentInputConnection());
                    if (msg != null) Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
                    if (drawer.getVisibility() == View.VISIBLE) showDrawer(false);
                });
            } catch (Exception e) {
                ui.post(() -> Toast.makeText(this, "Envoi impossible : " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        });
    }

    // ---------------------------------------------------------------- tiroir + ami
    private void toggleDrawer() { showDrawer(drawer.getVisibility() != View.VISIBLE); }

    private void showDrawer(boolean on) {
        drawer.setVisibility(on ? View.VISIBLE : View.GONE);
        keys.setVisibility(on ? View.GONE : View.VISIBLE);
        drawerBtn.setText(on ? "⌨" : "🙂");
        if (!on) return;
        drawerGrid.removeAllViews();
        final int gen = ++generation;
        final int cell = (getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 8)) / 4 - Ui.dp(this, 4);
        worker.execute(() -> {
            List<Recipe> all = store.ranker.rank(new java.util.LinkedHashMap<>(), store.context(), false, store.activeFriend() != null, 0);
            List<Bitmap> bmps = new ArrayList<>();
            for (Recipe r : all) bmps.add(renderer.thumb(r, cell));
            ui.post(() -> {
                if (gen != generation) return;
                LinearLayout row = null; int used = 4;
                for (int i = 0; i < all.size(); i++) {
                    int span = all.get(i).isDuo() ? 2 : 1;
                    if (used + span > 4) { row = new LinearLayout(this); drawerGrid.addView(row); used = 0; }
                    row.addView(stickerView(all.get(i), bmps.get(i), cell));
                    used += span;
                }
            });
        });
    }

    private void cycleFriend() {
        List<Store.Friend> fs = store.friends();
        Store.Friend cur = store.activeFriend();
        int idx = -1;
        for (int i = 0; i < fs.size(); i++) if (cur != null && fs.get(i).id.equals(cur.id)) idx = i;
        int next = idx + 1; // ... dernier ami -> aucun -> premier
        store.setActiveFriend(next < fs.size() ? fs.get(next).id : null);
        updateFriendChip();
        if (drawer.getVisibility() == View.VISIBLE) showDrawer(true);
        refresh();
    }

    private void updateFriendChip() {
        Store.Friend f = store.activeFriend();
        friendChip.setText(f == null ? "👤" : "👥 " + f.name);
        friendChip.setContentDescription(f == null ? "Aucun ami : stickers solo" : "Scènes à deux avec " + f.name);
    }
}
