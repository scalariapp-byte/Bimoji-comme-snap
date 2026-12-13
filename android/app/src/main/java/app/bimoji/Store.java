package app.bimoji;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;

import app.bimoji.engine.Ctx;
import app.bimoji.engine.Data;
import app.bimoji.engine.Nlp;
import app.bimoji.engine.Ranker;

/** Réglages (SharedPreferences, sur l'appareil) + moteur partagé entre l'app et le clavier. */
public final class Store {
    public static final class Friend { public String id, name, birthday, pack; }

    private static Store instance;
    public final Data data;
    public final Nlp nlp;
    public final Ranker ranker;
    private final SharedPreferences p;

    public static synchronized Store get(Context c) {
        if (instance == null) instance = new Store(c.getApplicationContext());
        return instance;
    }

    private Store(Context c) {
        p = c.getSharedPreferences("bimoji", Context.MODE_PRIVATE);
        try (InputStream in = c.getAssets().open("bimoji.json")) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) bo.write(buf, 0, n);
            data = new Data(new String(bo.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("bimoji.json illisible", e);
        }
        nlp = new Nlp(data);
        ranker = new Ranker(data);
        if (!p.contains("friends")) {
            Friend demo = new Friend();
            demo.id = "demo"; demo.name = "Démo"; demo.birthday = ""; demo.pack = "default";
            List<Friend> l = new ArrayList<>(); l.add(demo);
            saveFriends(l);
            p.edit().putString("active", "demo").apply();
        }
    }

    public String myPack() { return p.getString("myPack", "default"); }
    public void setMyPack(String id) { p.edit().putString("myPack", id).apply(); }
    /** Incrémenté à chaque enregistrement d'avatar ou import de planche (invalide les caches d'images). */
    public int packVersion() { return p.getInt("packVersion", 0); }
    public void bumpPackVersion() { p.edit().putInt("packVersion", packVersion() + 1).apply(); }
    public String myBirthday() { return p.getString("myBirthday", ""); }
    public void setMyBirthday(String iso) { p.edit().putString("myBirthday", iso).apply(); }

    public List<Friend> friends() {
        List<Friend> l = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(p.getString("friends", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Friend f = new Friend();
                f.id = o.getString("id"); f.name = o.getString("name"); f.birthday = o.optString("birthday", ""); f.pack = o.getString("pack");
                l.add(f);
            }
        } catch (Exception ignored) { }
        return l;
    }
    public void saveFriends(List<Friend> l) {
        JSONArray a = new JSONArray();
        try {
            for (Friend f : l) a.put(new JSONObject().put("id", f.id).put("name", f.name).put("birthday", f.birthday).put("pack", f.pack));
        } catch (Exception ignored) { }
        p.edit().putString("friends", a.toString()).apply();
    }
    public Friend activeFriend() {
        String id = p.getString("active", "");
        for (Friend f : friends()) if (f.id.equals(id)) return f;
        return null;
    }
    public void setActiveFriend(String id) { p.edit().putString("active", id == null ? "" : id).apply(); }

    /** Météo saisie à la main : valable seulement le jour où elle a été choisie. */
    public String weather() { return LocalDate.now().toString().equals(p.getString("weatherDay", "")) ? p.getString("weather", "none") : "none"; }
    public void setWeather(String w) { p.edit().putString("weather", w).putString("weatherDay", LocalDate.now().toString()).apply(); }
    public boolean airport() { return LocalDate.now().toString().equals(p.getString("airportDay", "")); }
    public void setAirport(boolean on) { p.edit().putString("airportDay", on ? LocalDate.now().toString() : "").apply(); }

    public LinkedHashMap<String, Double> context() {
        LocalDateTime now = LocalDateTime.now();
        Friend f = activeFriend();
        LinkedHashMap<String, Double> air = new LinkedHashMap<>();
        if (airport()) air.put("airport", 1.0);
        return Ctx.merge(Ctx.time(now), Ctx.calendar(now.toLocalDate(), myBirthday(), f == null ? null : f.birthday), Ctx.weather(weather()), air);
    }
}
