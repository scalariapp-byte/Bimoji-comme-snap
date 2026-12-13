package app.bimoji;

import android.content.Context;
import android.content.Intent;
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
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputMethodManager;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import app.bimoji.engine.Ranker.Recipe;

/**
 * Panneau Bimoji : pas de clavier de lettres. On tape avec son clavier habituel (Gboard,
 * Samsung…), on bascule sur Bimoji avec la touche 🌐 / ⌨ de ce clavier, et le bouton « ABC »
 * ramène au clavier précédent.
 * À l'ouverture, le texte déjà tapé dans le champ est lu et analysé SUR L'APPAREIL (l'app n'a
 * pas la permission Internet) : la ligne du haut propose les stickers qui collent au message,
 * la grille dessous tous les stickers triés selon l'heure, la date et l'ami choisi.
 */
public final class BimojiIME extends InputMethodService {
    private Store store;
    private Renderer renderer;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private int stripGen, gridGen;
    private boolean persoMode;
    private TextView gridLabel, persoChip;
    private static final int PAGE = 32;

    private LinearLayout strip, grid;
    private TextView friendChip, stripTitle;
    private ScrollView gridScroll;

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
        TextView abc = chip("ABC", v -> backToKeyboard(), Ui.ACCENT);
        abc.setContentDescription("Revenir au clavier");
        abc.setOnLongClickListener(v -> { pickKeyboard(); return true; });
        bar.addView(abc);
        friendChip = chip("", v -> cycleFriend(), Ui.SPECIAL);
        bar.addView(friendChip);
        TextView title = new TextView(c);
        title.setText("Bimoji");
        title.setTextColor(Ui.MUTED);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        title.setGravity(Gravity.CENTER);
        bar.addView(title, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        TextView edit = chip("✏️", v -> openEditor(), Ui.SPECIAL);
        edit.setContentDescription("Modifier mon avatar");
        bar.addView(edit);
        TextView del = chip("⌫", v -> { tap(v); deleteOne(); }, Ui.SPECIAL);
        del.setContentDescription("Effacer");
        bar.addView(del);
        root.addView(bar);

        stripTitle = label("");
        root.addView(stripTitle);
        HorizontalScrollView hs = new HorizontalScrollView(c);
        hs.setHorizontalScrollBarEnabled(false);
        strip = new LinearLayout(c);
        strip.setOrientation(LinearLayout.HORIZONTAL);
        strip.setGravity(Gravity.CENTER_VERTICAL);
        strip.setPadding(Ui.dp(c, 2), 0, Ui.dp(c, 2), 0);
        hs.addView(strip);
        root.addView(hs, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(c, 76)));

        LinearLayout gbar = new LinearLayout(c);
        gbar.setGravity(Gravity.CENTER_VERTICAL);
        gridLabel = label("Tous les Bimoji");
        gbar.addView(gridLabel, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        persoChip = chip("🧑 Persos", v -> { persoMode = !persoMode; fillGrid(); }, Ui.SPECIAL);
        gbar.addView(persoChip);
        root.addView(gbar);
        gridScroll = new ScrollView(c);
        grid = new LinearLayout(c);
        grid.setOrientation(LinearLayout.VERTICAL);
        grid.setPadding(Ui.dp(c, 4), 0, Ui.dp(c, 4), Ui.dp(c, 4));
        gridScroll.addView(grid);
        root.addView(gridScroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(c, 200)));

        updateFriendChip();
        return root;
    }

    private TextView label(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(Ui.MUTED);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        t.setPadding(Ui.dp(this, 10), Ui.dp(this, 4), Ui.dp(this, 10), Ui.dp(this, 2));
        t.setSingleLine(true);
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        return t;
    }

    private TextView chip(String text, View.OnClickListener l, int bg) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(Ui.TEXT);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        t.setGravity(Gravity.CENTER);
        t.setMinWidth(Ui.dp(this, 48));
        t.setPadding(Ui.dp(this, 10), 0, Ui.dp(this, 10), 0);
        t.setBackground(Ui.pressable(this, bg, Ui.KEY_DOWN));
        t.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, Ui.dp(this, 44));
        lp.setMargins(0, 0, Ui.dp(this, 4), 0);
        t.setLayoutParams(lp);
        return t;
    }

    private void tap(View v) { v.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }

    // ---------------------------------------------------------------- actions
    /** Retour au clavier d'où l'on vient (Gboard, Samsung…). */
    private void backToKeyboard() {
        if (Build.VERSION.SDK_INT >= 28) {
            if (switchToPreviousInputMethod()) return;
            if (switchToNextInputMethod(false)) return;
        }
        pickKeyboard();
    }

    private void pickKeyboard() {
        InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (imm != null) imm.showInputMethodPicker();
    }

    private void openEditor() {
        Intent i = new Intent(this, AvatarActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(i);
    }

    private void deleteOne() {
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DEL));
        ic.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DEL));
    }

    // ---------------------------------------------------------------- cycle de vie de la saisie
    @Override public void onStartInputView(EditorInfo info, boolean restarting) {
        super.onStartInputView(info, restarting);
        if (strip == null) return;
        updateFriendChip();
        refresh();
        fillGrid();
    }

    @Override public void onUpdateSelection(int oldSelStart, int oldSelEnd, int newSelStart, int newSelEnd, int candStart, int candEnd) {
        super.onUpdateSelection(oldSelStart, oldSelEnd, newSelStart, newSelEnd, candStart, candEnd);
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

    /** Lit le texte déjà tapé avant le curseur, l'analyse en tâche de fond, affiche les suggestions. */
    private void refresh() {
        if (strip == null) return;
        InputConnection ic = getCurrentInputConnection();
        EditorInfo info = getCurrentInputEditorInfo();
        CharSequence before = ic == null || isPassword(info) ? null : ic.getTextBeforeCursor(300, 0);
        final String text = before == null ? "" : before.toString();
        final int gen = ++stripGen;
        final int px = Ui.dp(this, 68);
        worker.execute(() -> {
            List<Recipe> list = text.trim().isEmpty() ? new ArrayList<>()
                    : store.ranker.rank(store.nlp.analyze(text).intents, store.context(), true, store.activeFriend() != null, 10);
            List<Bitmap> bmps = new ArrayList<>();
            for (Recipe r : list) bmps.add(renderer.thumb(r, px));
            ui.post(() -> { if (gen == stripGen) showSuggestions(text, list, bmps, px); });
        });
    }

    private void showSuggestions(String text, List<Recipe> list, List<Bitmap> bmps, int px) {
        strip.removeAllViews();
        String t = text.trim();
        if (t.length() > 40) t = "…" + t.substring(t.length() - 40);
        if (list.isEmpty()) {
            stripTitle.setText(t.isEmpty() ? "Pour ton message" : "Pour « " + t + " »");
            TextView hint = new TextView(this);
            hint.setText(t.isEmpty()
                    ? "Écris ton message avec ton clavier (ex. « mdr », « j'ai faim »), puis reviens ici."
                    : "Rien de précis pour ce message : choisis dans la grille.");
            hint.setTextColor(Ui.MUTED);
            hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            hint.setPadding(Ui.dp(this, 8), 0, Ui.dp(this, 8), 0);
            strip.addView(hint);
            return;
        }
        stripTitle.setText("Pour « " + t + " »");
        for (int i = 0; i < list.size(); i++) strip.addView(stickerView(list.get(i), bmps.get(i), px));
    }

    /** Grille paginée (32 par page) : les bitmaps de ~900 stickers ne tiennent pas en mémoire d'un coup. */
    private void fillGrid() {
        grid.removeAllViews();
        gridScroll.scrollTo(0, 0);
        gridLabel.setText(persoMode ? "Persos" : "Tous les Bimoji");
        persoChip.setText(persoMode ? "← Bimoji" : "🧑 Persos");
        final int gen = ++gridGen;
        worker.execute(() -> {
            List<Recipe> all;
            if (persoMode) { all = new ArrayList<>(); for (String id : store.data.persos) all.add(Recipe.extra(id)); }
            else all = store.ranker.rank(new LinkedHashMap<>(), store.context(), false, store.activeFriend() != null, 0);
            ui.post(() -> { if (gen == gridGen) addPage(all, 0, gen); });
        });
    }

    private void addPage(List<Recipe> all, int from, int gen) {
        final int cell = (getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 8)) / 4 - Ui.dp(this, 8);
        final int to = Math.min(all.size(), from + PAGE);
        worker.execute(() -> {
            List<Bitmap> bmps = new ArrayList<>();
            for (int i = from; i < to; i++) bmps.add(renderer.thumb(all.get(i), cell));
            ui.post(() -> {
                if (gen != gridGen) return;
                if (grid.getChildCount() > 0) grid.removeViewAt(grid.getChildCount() - 1); // bouton « Plus »
                LinearLayout row = null; int used = 4;
                for (int i = from; i < to; i++) {
                    Recipe r = all.get(i);
                    int span = r.isDuo() ? 2 : 1;
                    if (used + span > 4) { row = new LinearLayout(this); grid.addView(row); used = 0; }
                    row.addView(stickerView(r, bmps.get(i - from), cell));
                    used += span;
                }
                if (to < all.size()) {
                    TextView more = chip("Plus (" + (all.size() - to) + ")", v -> addPage(all, to, gen), Ui.SPECIAL);
                    grid.addView(more);
                } else grid.addView(new View(this));
            });
        });
    }

    private ImageView stickerView(Recipe r, Bitmap b, int h) {
        ImageView iv = new ImageView(this);
        iv.setImageBitmap(b);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setContentDescription(r.caption != null ? r.caption : "Bimoji");
        iv.setBackground(Ui.pressable(this, 0x00000000, Ui.KEY_DOWN));
        int pad = Ui.dp(this, 2);
        iv.setPadding(pad, pad, pad, pad);
        int w = r.isDuo() ? h * 2 + Ui.dp(this, 8) : h;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(w + 2 * pad, h + 2 * pad);
        lp.setMargins(Ui.dp(this, 2), Ui.dp(this, 2), Ui.dp(this, 2), Ui.dp(this, 2));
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
                });
            } catch (Exception e) {
                ui.post(() -> Toast.makeText(this, "Envoi impossible : " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        });
    }

    // ---------------------------------------------------------------- ami
    private void cycleFriend() {
        List<Store.Friend> fs = store.friends();
        Store.Friend cur = store.activeFriend();
        int idx = -1;
        for (int i = 0; i < fs.size(); i++) if (cur != null && fs.get(i).id.equals(cur.id)) idx = i;
        int next = idx + 1; // ... dernier ami -> aucun -> premier
        store.setActiveFriend(next < fs.size() ? fs.get(next).id : null);
        updateFriendChip();
        refresh();
        fillGrid();
    }

    private void updateFriendChip() {
        Store.Friend f = store.activeFriend();
        friendChip.setText(f == null ? "👤 Solo" : "👥 " + f.name);
        friendChip.setContentDescription(f == null ? "Aucun ami : stickers solo" : "Scènes à deux avec " + f.name);
    }
}
