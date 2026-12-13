package app.bimoji;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.inputmethod.InputMethodInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import app.bimoji.engine.Ranker.Recipe;

/** Écran de réglages : activer le clavier, essayer, gérer les amis et la planche, galerie à partager. */
public final class MainActivity extends Activity {
    private static final int PICK_MINE = 1, PICK_FRIEND = 2;
    private static final String[] WEATHER_KEYS = {"none", "rain", "snow", "sunny", "hot", "cold"};
    private static final String[] WEATHER_LABELS = {"Pas de météo", "🌧️ Pluie", "❄️ Neige", "😎 Soleil", "🥵 Canicule", "🥶 Froid"};

    private Store store;
    private Renderer renderer;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private LinearLayout col, friendsBox, gallery;
    private TextView status, packLabel;
    private ImageView logo;
    private Store.Friend pendingFriend;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        store = Store.get(this);
        renderer = new Renderer(this);
        getWindow().setStatusBarColor(Ui.BG);
        getWindow().setNavigationBarColor(Ui.BG);

        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Ui.BG);
        sv.setFillViewport(true);
        col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int pad = Ui.dp(this, 18);
        col.setPadding(pad, pad, pad, pad);
        sv.addView(col);
        if (Build.VERSION.SDK_INT >= 30) {
            sv.setOnApplyWindowInsetsListener((v, ins) -> {
                Insets s = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(s.left, s.top, s.right, s.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(sv);
        build();
    }

    @Override protected void onResume() {
        super.onResume();
        updateStatus();
        refreshPacks();
    }

    private void refreshPacks() {
        // Retour de l'éditeur d'avatar : le pack a pu changer.
        logo.setImageBitmap(renderer.thumb(Recipe.parse("3||"), Ui.dp(this, 72)));
        packLabel.setText(packLabel());
        renderFriends();
        renderGallery();
    }
    @Override protected void onDestroy() { worker.shutdownNow(); super.onDestroy(); }

    // ---------------------------------------------------------------- construction
    private void build() {
        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        logo = new ImageView(this);
        logo.setImageBitmap(renderer.thumb(Recipe.parse("3||"), Ui.dp(this, 72)));
        head.addView(logo, new LinearLayout.LayoutParams(Ui.dp(this, 72), Ui.dp(this, 72)));
        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        titles.setPadding(Ui.dp(this, 14), 0, 0, 0);
        titles.addView(text("Bimoji", 30, Ui.TEXT, true));
        titles.addView(text("Tes stickers dans toutes tes apps de chat, à côté de ton clavier habituel", 14, Ui.MUTED, false));
        head.addView(titles);
        col.addView(head);

        section("1 · Activer le panneau Bimoji");
        status = text("", 15, Ui.TEXT, false);
        col.addView(status);
        col.addView(button("Activer Bimoji dans les réglages", v -> startActivity(new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS))));
        col.addView(button("Ouvrir le sélecteur de clavier", v -> {
            InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
            imm.showInputMethodPicker();
        }));
        col.addView(text("Garde ton clavier habituel comme clavier principal. Bimoji n'a pas de lettres : c'est un panneau de stickers que tu ouvres en changeant de clavier, comme le panneau emoji.", 13, Ui.MUTED, false));
        col.addView(text("• Gboard : touche 🌐 à gauche de l'espace, ou appui long sur la barre d'espace.\n• Clavier Samsung : touche ⌨ / 🌐 de la barre d'outils, ou glisser sur la barre d'espace (Réglages du clavier Samsung → Changement de langue et clavier).\n• Partout : l'icône clavier ⌨ en bas de l'écran pendant la saisie.\nDans Bimoji, le bouton « ABC » te ramène à ton clavier.", 13, Ui.TEXT, false));
        col.addView(text("Android affiche un avertissement pour tout clavier tiers (« peut collecter le texte saisi »). Bimoji n'a pas la permission Internet : il ne peut rien envoyer.", 12, Ui.MUTED, false));

        section("2 · Essayer ici");
        EditText test = new EditText(this);
        test.setHint("Tape « mdr », « bon anniv », « il pleut »…");
        test.setHintTextColor(Ui.MUTED);
        test.setTextColor(Ui.TEXT);
        test.setBackground(Ui.round(0xFF1E1A28, Ui.dp(this, 10)));
        test.setPadding(Ui.dp(this, 12), Ui.dp(this, 12), Ui.dp(this, 12), Ui.dp(this, 12));
        test.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        col.addView(test);
        col.addView(text("Écris ton message avec ton clavier, puis bascule sur Bimoji : le panneau lit le texte déjà tapé et propose les stickers qui vont avec. Pareil dans WhatsApp, Messages, Instagram, Telegram…", 13, Ui.MUTED, false));

        section("3 · Ami pour les scènes à deux");
        col.addView(text("Bimoji ne sait pas à qui tu écris : choisis l'ami avec le bouton 👥 du panneau. Le jour de son anniversaire, la scène d'anniversaire passe en tête.", 13, Ui.MUTED, false));
        friendsBox = new LinearLayout(this);
        friendsBox.setOrientation(LinearLayout.VERTICAL);
        col.addView(friendsBox);
        col.addView(button("+ Ajouter un ami", v -> addFriendDialog()));
        renderFriends();

        section("4 · Mon avatar");
        packLabel = text(packLabel(), 14, Ui.TEXT, false);
        col.addView(packLabel);
        col.addView(button("🎨 Personnaliser mes Bimoji (style peint)", v -> startActivity(AvatarActivity.forMe(this))));
        col.addView(text(PAINT_BLURB, 12, Ui.MUTED, false));
        col.addView(button("✏️ Avatar style dessin (378 options)", v -> startActivity(AvatarActivity.forMeDrawn(this))));
        col.addView(text(AVATAR_BLURB, 12, Ui.MUTED, false));
        col.addView(button("Utiliser ma planche dessinée", v -> { store.setMyPack("default"); store.bumpPackVersion(); refreshPacks(); }));
        Button bday = button(birthdayLabel(), null);
        bday.setOnClickListener(v -> pickDate(store.myBirthday(), iso -> { store.setMyBirthday(iso); bday.setText(birthdayLabel()); }));
        col.addView(bday);
        col.addView(button("Importer une planche 4×4", v -> pickImage(PICK_MINE)));
        col.addView(text("Même ordre de poses que la planche d'origine : pouce, couronne, fou rire, lunettes / choqué, énervé, blasé, bisou / réfléchit, haussement, stress, capuche / gamer, dodo, toi, coup de foudre.", 12, Ui.MUTED, false));

        section("5 · Aujourd'hui");
        Spinner weather = new Spinner(this);
        weather.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, WEATHER_LABELS));
        for (int i = 0; i < WEATHER_KEYS.length; i++) if (WEATHER_KEYS[i].equals(store.weather())) weather.setSelection(i);
        weather.setBackground(Ui.round(0xFFE9E4F5, Ui.dp(this, 10)));
        weather.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(android.widget.AdapterView<?> p, View v, int i, long id) {
                if (!WEATHER_KEYS[i].equals(store.weather())) { store.setWeather(WEATHER_KEYS[i]); renderGallery(); }
            }
            @Override public void onNothingSelected(android.widget.AdapterView<?> p) { }
        });
        col.addView(weather, lp(Ui.dp(this, 48)));
        CheckBox airport = new CheckBox(this);
        airport.setText("Je suis à l'aéroport");
        airport.setTextColor(Ui.TEXT);
        airport.setChecked(store.airport());
        airport.setOnCheckedChangeListener((v, on) -> { store.setAirport(on); renderGallery(); });
        col.addView(airport);
        col.addView(text("Heure, fêtes et anniversaires sont lus sur l'horloge du téléphone. Météo et aéroport se règlent ici, pour la journée : sans accès Internet ni localisation, l'app ne peut pas les deviner.", 12, Ui.MUTED, false));

        section("Galerie (tap = partager)");
        gallery = new LinearLayout(this);
        gallery.setOrientation(LinearLayout.VERTICAL);
        col.addView(gallery);
    }

    private static final String PAINT_BLURB = "Garde le dessin peint de ta planche (visage, coiffure, 16 poses) et change teint, cheveux, sweat, néons et fond : 1,7 million de combinaisons, plus des couleurs libres.";
    private static final String AVATAR_BLURB = "40 réglages : teint, visage, yeux, sourcils, nez, bouche, 26 couleurs de cheveux, coupes, textures, barbe, lunettes, couvre-chefs, bijoux, tenues, fonds… 378 options et des milliards de milliards de combinaisons. Les 16 poses de stickers sont redessinées avec ton avatar.";

    private String packLabel() {
        String p = store.myPack();
        return "Stickers actuels : " + ("default".equals(p) ? "la planche dessinée" : p.startsWith("avatar-") ? "ton avatar personnalisé" : "ta planche importée");
    }

    private TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(color);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        if (bold) t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        t.setPadding(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
        return t;
    }

    private void section(String title) {
        TextView t = text(title, 18, Ui.TEXT, true);
        t.setPadding(0, Ui.dp(this, 22), 0, Ui.dp(this, 6));
        col.addView(t);
    }

    private Button button(String label, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(0xFFFFFFFF);
        b.setBackground(Ui.pressable(this, Ui.ACCENT, 0xFF6D3FD9));
        if (l != null) b.setOnClickListener(l);
        LinearLayout.LayoutParams p = lp(Ui.dp(this, 48));
        p.setMargins(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
        b.setLayoutParams(p);
        return b;
    }

    private LinearLayout.LayoutParams lp(int h) { return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, h); }

    // ---------------------------------------------------------------- statut clavier
    private void updateStatus() {
        InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        boolean enabled = false;
        for (InputMethodInfo i : imm.getEnabledInputMethodList()) if (i.getPackageName().equals(getPackageName())) enabled = true;
        String current = Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
        boolean selected = current != null && current.startsWith(getPackageName() + "/");
        status.setText(selected ? "✅ Bimoji est ton clavier actuel." : enabled ? "☑️ Activé. Choisis-le maintenant comme clavier." : "⬜ Pas encore activé.");
    }

    // ---------------------------------------------------------------- amis
    private void renderFriends() {
        friendsBox.removeAllViews();
        Store.Friend active = store.activeFriend();
        for (Store.Friend f : store.friends()) {
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
            ImageView av = new ImageView(this);
            av.setImageBitmap(renderer.tile(f.pack, 1));
            av.setContentDescription("Modifier l'avatar de " + f.name);
            av.setOnClickListener(v -> startActivity(AvatarActivity.forFriend(this, f.id)));
            row.addView(av, new LinearLayout.LayoutParams(Ui.dp(this, 44), Ui.dp(this, 44)));
            boolean on = active != null && active.id.equals(f.id);
            String bd = f.birthday == null || f.birthday.isEmpty() ? "" : "  🎂 " + f.birthday.substring(8) + "/" + f.birthday.substring(5, 7);
            TextView name = text((on ? "● " : "○ ") + f.name + bd, 16, on ? Ui.TEXT : Ui.MUTED, on);
            name.setPadding(Ui.dp(this, 12), 0, 0, 0);
            name.setOnClickListener(v -> { store.setActiveFriend(f.id); renderFriends(); renderGallery(); });
            row.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            TextView del = text("Retirer", 14, 0xFFF87171, false);
            del.setPadding(Ui.dp(this, 12), Ui.dp(this, 10), 0, Ui.dp(this, 10));
            del.setOnClickListener(v -> {
                List<Store.Friend> l = store.friends();
                l.removeIf(x -> x.id.equals(f.id));
                store.saveFriends(l);
                if (on) store.setActiveFriend(null);
                renderFriends(); renderGallery();
            });
            row.addView(del);
            friendsBox.addView(row);
        }
    }

    private void addFriendDialog() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Ui.dp(this, 20), Ui.dp(this, 8), Ui.dp(this, 20), 0);
        EditText name = new EditText(this);
        name.setHint("Prénom");
        box.addView(name);
        EditText bday = new EditText(this);
        bday.setHint("Anniversaire JJ/MM (optionnel)");
        bday.setInputType(InputType.TYPE_CLASS_DATETIME);
        box.addView(bday);
        new AlertDialog.Builder(this)
                .setTitle("Nouvel ami")
                .setMessage("Crée son avatar (tu pourras le modifier en touchant sa photo), ou importe sa planche 4×4 (mêmes 16 poses, même ordre).")
                .setView(box)
                .setNeutralButton("Annuler", null)
                .setPositiveButton("Créer son avatar", (d, w) -> {
                    String n = name.getText().toString().trim();
                    startActivity(AvatarActivity.forNewFriend(this, n.isEmpty() ? "Ami" : n, parseDayMonth(bday.getText().toString())));
                })
                .setNegativeButton("Importer sa planche", (d, w) -> {
                    Store.Friend f = new Store.Friend();
                    f.id = "f" + System.currentTimeMillis();
                    f.name = name.getText().toString().trim().isEmpty() ? "Ami" : name.getText().toString().trim();
                    f.birthday = parseDayMonth(bday.getText().toString());
                    pendingFriend = f;
                    pickImage(PICK_FRIEND);
                }).show();
    }

    /** "13/12" -> "2000-12-13" (l'année est ignorée pour les anniversaires). */
    static String parseDayMonth(String s) {
        String[] p = s.trim().split("[/.\\- ]+");
        try {
            int d = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]);
            return LocalDate.of(2000, m, d).toString();
        } catch (Exception e) { return ""; }
    }

    // ---------------------------------------------------------------- import de planche
    private void pickImage(int code) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("image/*");
        startActivityForResult(i, code);
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        Toast.makeText(this, "Découpage de la planche…", Toast.LENGTH_SHORT).show();
        worker.execute(() -> {
            try {
                String id = slice(uri);
                ui.post(() -> {
                    if (code == PICK_MINE) { store.setMyPack(id); packLabel.setText(packLabel()); }
                    else if (pendingFriend != null) {
                        pendingFriend.pack = id;
                        List<Store.Friend> l = store.friends();
                        l.add(pendingFriend);
                        store.saveFriends(l);
                        store.setActiveFriend(pendingFriend.id);
                        pendingFriend = null;
                    }
                    store.bumpPackVersion();
                    logo.setImageBitmap(renderer.thumb(Recipe.parse("3||"), Ui.dp(this, 72)));
                    renderFriends(); renderGallery();
                    Toast.makeText(this, "Planche importée : 16 poses", Toast.LENGTH_SHORT).show();
                });
            } catch (Exception e) {
                ui.post(() -> Toast.makeText(this, "Import impossible : " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        });
    }

    /** Découpe une planche 4×4 en 16 vignettes WebP dans files/packs/<id>/. Rien ne quitte le téléphone. */
    private String slice(Uri uri) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in, null, o); }
        if (o.outWidth < 200 || o.outHeight < 200) throw new IllegalArgumentException("image trop petite");
        o.inJustDecodeBounds = false;
        o.inSampleSize = 1;
        while (Math.max(o.outWidth, o.outHeight) / o.inSampleSize > 2600) o.inSampleSize *= 2;
        Bitmap sheet;
        try (InputStream in = getContentResolver().openInputStream(uri)) { sheet = BitmapFactory.decodeStream(in, null, o); }
        if (sheet == null) throw new IllegalArgumentException("format non lu");
        String id = "p" + Long.toString(System.currentTimeMillis(), 36);
        File dir = new File(getFilesDir(), "packs/" + id);
        if (!dir.mkdirs()) throw new IllegalStateException("stockage indisponible");
        float cw = sheet.getWidth() / 4f, ch = sheet.getHeight() / 4f;
        int inset = Math.round(3 * sheet.getWidth() / 1254f);
        android.graphics.Paint paint = new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG);
        for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++) {
            Bitmap t = Bitmap.createBitmap(320, 320, Bitmap.Config.ARGB_8888);
            Rect src = new Rect(Math.round(c * cw) + inset, Math.round(r * ch) + inset, Math.round((c + 1) * cw) - inset, Math.round((r + 1) * ch) - inset);
            new android.graphics.Canvas(t).drawBitmap(sheet, src, new Rect(0, 0, 320, 320), paint);
            try (FileOutputStream fo = new FileOutputStream(new File(dir, String.format(Locale.ROOT, "%02d.webp", r * 4 + c + 1)))) {
                t.compress(Build.VERSION.SDK_INT >= 30 ? Bitmap.CompressFormat.WEBP_LOSSY : Bitmap.CompressFormat.WEBP, 88, fo);
            }
        }
        return id;
    }

    // ---------------------------------------------------------------- date
    interface OnDate { void set(String iso); }

    private void pickDate(String current, OnDate cb) {
        LocalDate d = current == null || current.isEmpty() ? LocalDate.of(2005, 1, 1) : LocalDate.parse(current);
        new DatePickerDialog(this, (v, y, m, day) -> cb.set(LocalDate.of(y, m + 1, day).toString()), d.getYear(), d.getMonthValue() - 1, d.getDayOfMonth()).show();
    }

    private String birthdayLabel() {
        String b = store.myBirthday();
        return b.isEmpty() ? "🎂 Mon anniversaire : non défini" : "🎂 Mon anniversaire : " + b.substring(8) + "/" + b.substring(5, 7);
    }

    // ---------------------------------------------------------------- galerie
    private void renderGallery() {
        if (gallery == null) return;
        final int cell = (getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 36)) / 4 - Ui.dp(this, 6);
        worker.execute(() -> {
            List<Recipe> all = store.ranker.rank(new LinkedHashMap<>(), store.context(), false, store.activeFriend() != null, 0);
            List<Bitmap> bmps = new ArrayList<>();
            for (Recipe r : all) bmps.add(renderer.thumb(r, cell));
            ui.post(() -> {
                gallery.removeAllViews();
                LinearLayout row = null; int used = 4;
                for (int i = 0; i < all.size(); i++) {
                    Recipe r = all.get(i);
                    int span = r.isDuo() ? 2 : 1;
                    if (used + span > 4) { row = new LinearLayout(this); gallery.addView(row); used = 0; }
                    ImageView iv = new ImageView(this);
                    iv.setImageBitmap(bmps.get(i));
                    iv.setPadding(Ui.dp(this, 3), Ui.dp(this, 3), Ui.dp(this, 3), Ui.dp(this, 3));
                    iv.setOnClickListener(v -> share(r));
                    row.addView(iv, new LinearLayout.LayoutParams(cell * span + Ui.dp(this, 6), cell + Ui.dp(this, 6)));
                    used += span;
                }
            });
        });
    }

    private void share(Recipe r) {
        worker.execute(() -> {
            try {
                File f = renderer.toFile(r);
                ui.post(() -> {
                    Intent chooser = Intent.createChooser(Sender.shareIntent(StickerProvider.uriFor(f)), "Envoyer le Bimoji");
                    chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(chooser);
                });
            } catch (Exception e) {
                ui.post(() -> Toast.makeText(this, "Partage impossible : " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        });
    }
}
