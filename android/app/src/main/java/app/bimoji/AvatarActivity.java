package app.bimoji;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/**
 * Éditeur d'avatar : la page web avatar.html (embarquée dans l'APK) dans une WebView.
 * Les fichiers sont servis depuis les assets sous une adresse fictive https://bimoji.local/ :
 * aucune requête ne sort du téléphone (l'app n'a pas la permission Internet).
 * À l'enregistrement, la page rend les 16 poses + les calques de décor et les passe à
 * {@link Bridge#savePack} ; on les écrit dans files/packs/&lt;id&gt;/ comme une planche importée.
 */
public final class AvatarActivity extends Activity {
    /** "me" (défaut) ou l'id d'un ami existant. */
    public static final String EXTRA_TARGET = "target";
    /** Création d'un nouvel ami : prénom et anniversaire (ISO, peut être vide). */
    public static final String EXTRA_NEW_NAME = "newName", EXTRA_NEW_BIRTHDAY = "newBirthday";
    /** Page de départ : peint.html (style de la planche, recoloré) ou avatar.html (style dessin). */
    public static final String EXTRA_PAGE = "page";

    private static final String HOST = "bimoji.local";
    private Store store;
    private WebView web;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        store = Store.get(this);
        getWindow().setStatusBarColor(Ui.BG);
        getWindow().setNavigationBarColor(Ui.BG);
        web = new WebView(this);
        web.setBackgroundColor(Ui.BG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true); // tout est servi localement par shouldInterceptRequest
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return serve(req.getUrl().getHost(), req.getUrl().getPath());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !HOST.equals(req.getUrl().getHost()); // aucun lien sortant
            }
        });
        if (Build.VERSION.SDK_INT >= 30) {
            web.setOnApplyWindowInsetsListener((v, ins) -> {
                Insets i = ins.getInsets(WindowInsets.Type.systemBars());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(web);
        String page = "avatar.html".equals(getIntent().getStringExtra(EXTRA_PAGE)) ? "avatar.html" : "peint.html";
        web.loadUrl("https://" + HOST + "/" + page);
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private WebResourceResponse serve(String host, String path) {
        if (!HOST.equals(host) || path == null) return notFound();
        String p = path.startsWith("/") ? path.substring(1) : path;
        if (p.isEmpty() || p.contains("..")) return notFound();
        String mime = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript"
                : p.endsWith(".css") ? "text/css" : p.endsWith(".svg") ? "image/svg+xml"
                : p.endsWith(".webp") ? "image/webp" : p.endsWith(".png") ? "image/png" : "application/octet-stream";
        try {
            InputStream in = getAssets().open("web/" + p);
            return new WebResourceResponse(mime, "utf-8", in);
        } catch (Exception e) { return notFound(); }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new java.io.ByteArrayInputStream(new byte[0]));
    }

    private String targetPackId() {
        String t = getIntent().getStringExtra(EXTRA_TARGET);
        return t == null || "me".equals(t) ? "avatar-me" : "avatar-" + t;
    }

    /** Méthodes appelées par la page (thread du pont JavaScript, pas le thread UI). */
    final class Bridge {
        @JavascriptInterface public String getAvatar() {
            File f = new File(getFilesDir(), "packs/" + targetPackId() + "/avatar.json");
            if (!f.isFile()) return getIntent().hasExtra(EXTRA_NEW_NAME) ? "random" : null;
            try (InputStream in = new FileInputStream(f)) {
                byte[] buf = new byte[(int) f.length()];
                int n = 0;
                while (n < buf.length) { int r = in.read(buf, n, buf.length - n); if (r < 0) break; n += r; }
                return new String(buf, 0, n, StandardCharsets.UTF_8);
            } catch (Exception e) { return null; }
        }

        @JavascriptInterface public void savePack(String json) {
            try {
                String id = write(json);
                runOnUiThread(() -> { assign(id); Toast.makeText(AvatarActivity.this, "Avatar enregistré : 16 poses prêtes", Toast.LENGTH_SHORT).show(); setResult(RESULT_OK); finish(); });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(AvatarActivity.this, "Enregistrement impossible : " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }
    }

    /** Écrit le pack dans un dossier temporaire puis remplace l'ancien d'un coup. */
    private String write(String json) throws Exception {
        JSONObject o = new JSONObject(json);
        JSONArray tiles = o.getJSONArray("tiles");
        if (tiles.length() != 16) throw new IllegalArgumentException("16 poses attendues");
        String id = targetPackId();
        File root = new File(getFilesDir(), "packs");
        File tmp = new File(root, id + ".tmp"), dst = new File(root, id);
        deleteTree(tmp);
        if (!tmp.mkdirs()) throw new IllegalStateException("stockage indisponible");
        // Pas de calques propres (style peint : même cadrage que la planche) -> pas de dossier overlays,
        // le Renderer reprend alors les calques de la planche.
        File ov = new File(tmp, "overlays");
        JSONObject overlays = o.optJSONObject("overlays");
        if (overlays != null && overlays.length() > 0 && !ov.mkdirs()) throw new IllegalStateException("stockage indisponible");
        for (int i = 0; i < 16; i++) writeDataUrl(tiles.getString(i), new File(tmp, String.format(Locale.ROOT, "%02d.webp", i + 1)));
        if (overlays != null) for (Iterator<String> it = overlays.keys(); it.hasNext(); ) {
            String k = it.next();
            if (!k.matches("[a-z0-9]+_[0-9]{1,2}")) continue;
            writeDataUrl(overlays.getString(k), new File(ov, k + ".webp"));
        }
        try (FileOutputStream fo = new FileOutputStream(new File(tmp, "avatar.json"))) {
            fo.write(o.getJSONObject("avatar").toString().getBytes(StandardCharsets.UTF_8));
        }
        deleteTree(dst);
        if (!tmp.renameTo(dst)) throw new IllegalStateException("remplacement impossible");
        return id;
    }

    /** BitmapFactory lit le contenu (WebP ou PNG) quelle que soit l'extension. */
    private static void writeDataUrl(String url, File f) throws Exception {
        int comma = url.indexOf(',');
        if (!url.startsWith("data:image/") || comma < 0) throw new IllegalArgumentException("image invalide");
        try (FileOutputStream fo = new FileOutputStream(f)) { fo.write(Base64.decode(url.substring(comma + 1), Base64.DEFAULT)); }
    }

    static void deleteTree(File f) {
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }

    private void assign(String packId) {
        String target = getIntent().getStringExtra(EXTRA_TARGET);
        String newName = getIntent().getStringExtra(EXTRA_NEW_NAME);
        if (newName != null) {
            Store.Friend f = new Store.Friend();
            f.id = target;
            f.name = newName;
            f.birthday = getIntent().getStringExtra(EXTRA_NEW_BIRTHDAY) == null ? "" : getIntent().getStringExtra(EXTRA_NEW_BIRTHDAY);
            f.pack = packId;
            List<Store.Friend> l = store.friends();
            l.removeIf(x -> x.id.equals(f.id));
            l.add(f);
            store.saveFriends(l);
            store.setActiveFriend(f.id);
        } else if (target == null || "me".equals(target)) {
            store.setMyPack(packId);
        } else {
            List<Store.Friend> l = store.friends();
            for (Store.Friend f : l) if (f.id.equals(target)) f.pack = packId;
            store.saveFriends(l);
        }
        store.bumpPackVersion();
    }

    // ---------------------------------------------------------------- lanceurs
    public static Intent forMe(Context c) { return new Intent(c, AvatarActivity.class).putExtra(EXTRA_TARGET, "me"); }

    public static Intent forMeDrawn(Context c) { return forMe(c).putExtra(EXTRA_PAGE, "avatar.html"); }

    /** Un ami a son propre visage : on part du style dessin (lien vers le style peint dans la page). */
    public static Intent forFriend(Context c, String friendId) { return new Intent(c, AvatarActivity.class).putExtra(EXTRA_TARGET, friendId).putExtra(EXTRA_PAGE, "avatar.html"); }

    public static Intent forNewFriend(Context c, String name, String birthday) {
        return new Intent(c, AvatarActivity.class)
                .putExtra(EXTRA_TARGET, "f" + System.currentTimeMillis())
                .putExtra(EXTRA_NEW_NAME, name)
                .putExtra(EXTRA_NEW_BIRTHDAY, birthday)
                .putExtra(EXTRA_PAGE, "avatar.html");
    }
}
