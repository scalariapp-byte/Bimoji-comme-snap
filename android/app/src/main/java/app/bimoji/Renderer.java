package app.bimoji;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.util.LruCache;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Locale;

import app.bimoji.engine.Data;
import app.bimoji.engine.Ranker.Recipe;

/** Compose un sticker à partir de sa recette : pose + calque de décor + légende, ou scène à deux. */
public final class Renderer {
    private final Context c;
    private final Store store;
    private final LruCache<String, Bitmap> images = new LruCache<String, Bitmap>(24 * 1024 * 1024) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };
    private final LruCache<String, Bitmap> thumbs = new LruCache<String, Bitmap>(12 * 1024 * 1024) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };
    private final Paint img = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
    private static final Typeface BLACK = Typeface.create("sans-serif-black", Typeface.NORMAL);

    public Renderer(Context c) { this.c = c.getApplicationContext(); this.store = Store.get(c); }

    private int seenVersion = -1;

    /** Un avatar réenregistré garde le même dossier : on vide les caches quand la version change. */
    private void checkVersion() {
        int v = store.packVersion();
        if (v != seenVersion) { images.evictAll(); thumbs.evictAll(); seenVersion = v; }
    }

    private Bitmap load(String key) {
        Bitmap b = images.get(key);
        if (b != null) return b;
        try {
            InputStream in;
            if (key.startsWith("file:")) in = new java.io.FileInputStream(key.substring(5));
            else in = c.getAssets().open(key);
            try (InputStream s = in) { b = BitmapFactory.decodeStream(s); }
        } catch (Exception e) { return null; }
        if (b != null) images.put(key, b);
        return b;
    }

    public Bitmap tile(String pack, int id) {
        String name = String.format(Locale.ROOT, "%02d.webp", id);
        if (pack == null || "default".equals(pack)) return load("pack/" + name);
        Bitmap b = load("file:" + new File(c.getFilesDir(), "packs/" + pack + "/" + name).getPath());
        return b != null ? b : load("pack/" + name);
    }

    private void layer(Canvas cv, String pack, int tileId, String deco, Rect dst) {
        Bitmap t = tile(pack, tileId);
        if (t != null) cv.drawBitmap(t, null, dst, img);
        if (deco != null) {
            // Pack d'avatar : calques rendus sur la position de SA tête ; sinon calques de la planche.
            File own = pack == null ? null : new File(c.getFilesDir(), "packs/" + pack + "/overlays");
            Bitmap o = own != null && own.isDirectory()
                    ? load("file:" + new File(own, deco + "_" + tileId + ".webp").getPath())
                    : load("overlays/" + deco + "_" + tileId + ".webp");
            if (o != null) cv.drawBitmap(o, null, dst, img);
        }
    }

    /** @param friendPack pack de l'ami actif (null : pas de scène à deux possible) */
    public Bitmap render(Recipe r, int size, String myPack, String friendPack) {
        checkVersion();
        boolean duo = r.isDuo();
        int w = duo ? size * 2 : size;
        Bitmap out = Bitmap.createBitmap(w, size, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Path clip = new Path();
        clip.addRoundRect(new RectF(0, 0, w, size), size * 0.09f, size * 0.09f, Path.Direction.CW);
        cv.clipPath(clip);
        String caption;
        if (r.isExtra()) {
            Bitmap x = load("extra/" + r.extra + ".webp");
            if (x != null) cv.drawBitmap(x, null, new Rect(0, 0, size, size), img);
            return out;
        }
        if (duo) {
            Data.Duo d = store.data.duo(r.duo);
            layer(cv, myPack, d.me, d.meDeco, new Rect(0, 0, size, size));
            cv.save();
            cv.scale(-1, 1, size * 1.5f, 0); // l'ami fait face
            layer(cv, friendPack, d.friend, d.friendDeco, new Rect(size, 0, 2 * size, size));
            cv.restore();
            if (d.fx != null) {
                Bitmap fx = load("fx/" + d.fx + ".webp");
                if (fx != null) cv.drawBitmap(fx, null, new Rect(0, 0, w, size), img);
            }
            caption = d.caption;
        } else {
            layer(cv, myPack, r.tile, r.deco, new Rect(0, 0, size, size));
            caption = r.caption;
        }
        if (caption != null) drawCaption(cv, caption, w, size, duo);
        return out;
    }

    private void drawCaption(Canvas cv, String text, int w, int h, boolean duo) {
        int len = text.codePointCount(0, text.length());
        float cq = w / 100f;
        float px = (float) Math.min(14, 122.0 / Math.max(4, len)) * cq * (duo ? 0.55f : 1f);
        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        fill.setTypeface(BLACK); fill.setTextAlign(Paint.Align.CENTER); fill.setTextSize(px); fill.setColor(0xFFFFFFFF);
        float maxW = w * 0.92f, tw = fill.measureText(text);
        if (tw > maxW) { px *= maxW / tw; fill.setTextSize(px); }
        Paint stroke = new Paint(fill);
        stroke.setStyle(Paint.Style.STROKE); stroke.setStrokeJoin(Paint.Join.ROUND);
        stroke.setStrokeWidth(px * 0.14f); stroke.setColor(0xFF000000);
        float y = h * 0.95f - fill.descent();
        cv.save();
        cv.rotate(-3, w / 2f, y);
        cv.drawText(text, w / 2f, y + px * 0.08f, stroke); // ombre portée
        cv.drawText(text, w / 2f, y, stroke);
        cv.drawText(text, w / 2f, y, fill);
        cv.restore();
    }

    public Bitmap thumb(Recipe r, int size) {
        checkVersion();
        Store.Friend f = store.activeFriend();
        String key = r.key() + "@" + size + "@" + store.myPack() + "@" + (f == null ? "" : f.pack);
        Bitmap b = thumbs.get(key);
        if (b == null) { b = render(r, size, store.myPack(), f == null ? null : f.pack); thumbs.put(key, b); }
        return b;
    }

    /** PNG 512 px dans cache/stickers, servi par StickerProvider. */
    public File toFile(Recipe r) throws java.io.IOException {
        Store.Friend f = store.activeFriend();
        Bitmap b = render(r, 512, store.myPack(), f == null ? null : f.pack);
        File dir = new File(c.getCacheDir(), "stickers");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new java.io.IOException("cache indisponible");
        File[] old = dir.listFiles();
        if (old != null && old.length > 40) for (File o : old) if (System.currentTimeMillis() - o.lastModified() > 3600_000) o.delete();
        String name = "bimoji_" + Integer.toHexString((r.key() + store.myPack() + (f == null ? "" : f.pack) + store.packVersion()).hashCode()) + ".png";
        File out = new File(dir, name);
        try (FileOutputStream fo = new FileOutputStream(out)) { b.compress(Bitmap.CompressFormat.PNG, 100, fo); }
        return out;
    }

    public void clearThumbs() { thumbs.evictAll(); images.evictAll(); }
}
