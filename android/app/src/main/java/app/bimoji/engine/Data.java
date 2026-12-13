package app.bimoji.engine;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** Lexique + pack, chargés depuis assets/bimoji.json (généré par tools/export-data.mjs). */
public final class Data {
    public static final class Entry {
        public String intent, label, negTo; // negTo : intention de bascule si nié (ou null)
        public String[] toks;               // phrase, ou null si regex
        public Pattern re;
        public double w;
        public boolean neg;                  // négation possible
    }
    public static final class Tile { public int id; public String name; public boolean hat; public LinkedHashMap<String, Double> intW; public double pop; }
    public static final class Deco { public String id, label; public boolean topical; public LinkedHashMap<String, Double> ctx, intW; public Set<Integer> compat; }
    public static final class Caption { public String text; public LinkedHashMap<String, Double> intW; public Set<Integer> compat; }
    public static final class Extra { public String id; public LinkedHashMap<String, Double> intW; }
    public static final class Duo { public String id, fx, meDeco, friendDeco, caption; public int me, friend; public LinkedHashMap<String, Double> intW, ctx; }

    public final List<Entry> entries = new ArrayList<>();
    public final LinkedHashMap<String, String[]> emoji = new LinkedHashMap<>();
    public final Map<String, String[]> sms = new HashMap<>();
    public final Set<String> negators = new HashSet<>();
    public final List<Tile> tiles = new ArrayList<>();
    public final List<Deco> decos = new ArrayList<>();
    public final List<Caption> captions = new ArrayList<>();
    public final List<Duo> duos = new ArrayList<>();
    public final List<Extra> extras = new ArrayList<>();
    public final List<String> persos = new ArrayList<>();

    public Data(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        JSONArray lex = o.getJSONArray("lexicon");
        for (int i = 0; i < lex.length(); i++) {
            JSONArray pair = lex.getJSONArray(i);
            String intent = pair.getString(0);
            JSONArray list = pair.getJSONArray(1);
            for (int j = 0; j < list.length(); j++) entries.add(entry(intent, list.getJSONObject(j)));
        }
        for (JSONArray p : iter(o.getJSONArray("emoji"))) emoji.put(p.getString(0), strings(p.getJSONArray(1)));
        for (JSONArray p : iter(o.getJSONArray("sms"))) sms.put(p.getString(0), strings(p.getJSONArray(1)));
        JSONArray ng = o.getJSONArray("negators");
        for (int i = 0; i < ng.length(); i++) negators.add(ng.getString(i));

        JSONArray ts = o.getJSONArray("tiles");
        for (int i = 0; i < ts.length(); i++) {
            JSONObject t = ts.getJSONObject(i);
            Tile x = new Tile();
            x.id = t.getInt("id"); x.name = t.getString("name"); x.hat = t.getBoolean("hat");
            x.intW = weights(t.getJSONArray("int")); x.pop = t.getDouble("pop");
            tiles.add(x);
        }
        JSONArray ds = o.getJSONArray("decos");
        for (int i = 0; i < ds.length(); i++) {
            JSONObject d = ds.getJSONObject(i);
            Deco x = new Deco();
            x.id = d.getString("id"); x.label = d.getString("label"); x.topical = d.getBoolean("topical");
            x.ctx = weights(d.getJSONArray("ctx")); x.intW = weights(d.getJSONArray("int")); x.compat = ints(d.getJSONArray("compat"));
            decos.add(x);
        }
        JSONArray cs = o.getJSONArray("captions");
        for (int i = 0; i < cs.length(); i++) {
            JSONObject c = cs.getJSONObject(i);
            Caption x = new Caption();
            x.text = c.getString("text"); x.intW = weights(c.getJSONArray("int")); x.compat = ints(c.getJSONArray("compat"));
            captions.add(x);
        }
        JSONArray us = o.getJSONArray("duos");
        for (int i = 0; i < us.length(); i++) {
            JSONObject d = us.getJSONObject(i);
            Duo x = new Duo();
            x.id = d.getString("id"); x.me = d.getInt("me"); x.friend = d.getInt("friend");
            x.fx = d.isNull("fx") ? null : d.getString("fx");
            x.meDeco = d.isNull("meDeco") ? null : d.getString("meDeco");
            x.friendDeco = d.isNull("friendDeco") ? null : d.getString("friendDeco");
            x.caption = d.getString("caption"); x.intW = weights(d.getJSONArray("int")); x.ctx = weights(d.getJSONArray("ctx"));
            duos.add(x);
        }
        JSONArray ps = o.optJSONArray("persos");
        if (ps != null) for (int i = 0; i < ps.length(); i++) persos.add(ps.getString(i));
        JSONArray xs = o.optJSONArray("extras");
        if (xs != null) for (int i = 0; i < xs.length(); i++) {
            Extra x = new Extra();
            x.id = xs.getJSONObject(i).getString("id"); x.intW = weights(xs.getJSONObject(i).getJSONArray("int"));
            extras.add(x);
        }
    }

    private static Entry entry(String intent, JSONObject e) throws JSONException {
        Entry x = new Entry();
        x.intent = intent;
        if (e.has("s")) {
            String s = e.getString("s");
            int bar = s.indexOf('|');
            String p = bar >= 0 ? s.substring(0, bar) : s;
            x.toks = p.split(" ");
            x.w = bar >= 0 ? Double.parseDouble(s.substring(bar + 1)) : (x.toks.length > 1 ? 1 : 0.9);
            x.neg = true; x.label = p;
        } else if (e.has("re")) {
            x.re = Pattern.compile(e.getString("re"));
            x.w = e.getDouble("w"); x.label = e.getString("re");
            readNeg(x, e.get("neg"));
        } else {
            String p = e.getString("p");
            x.toks = p.split(" "); x.w = e.getDouble("w"); x.label = p;
            readNeg(x, e.get("neg"));
        }
        return x;
    }

    private static void readNeg(Entry x, Object neg) {
        if (neg instanceof String) { x.neg = true; x.negTo = (String) neg; }
        else x.neg = Boolean.TRUE.equals(neg);
    }

    private static List<JSONArray> iter(JSONArray a) throws JSONException {
        List<JSONArray> l = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) l.add(a.getJSONArray(i));
        return l;
    }
    private static String[] strings(JSONArray a) throws JSONException {
        String[] s = new String[a.length()];
        for (int i = 0; i < s.length; i++) s[i] = a.getString(i);
        return s;
    }
    private static Set<Integer> ints(JSONArray a) throws JSONException {
        Set<Integer> s = new HashSet<>();
        for (int i = 0; i < a.length(); i++) s.add(a.getInt(i));
        return s;
    }
    private static LinkedHashMap<String, Double> weights(JSONArray a) throws JSONException {
        LinkedHashMap<String, Double> m = new LinkedHashMap<>();
        for (int i = 0; i < a.length(); i++) m.put(a.getJSONArray(i).getString(0), a.getJSONArray(i).getDouble(1));
        return m;
    }

    public Tile tile(int id) { for (Tile t : tiles) if (t.id == id) return t; return null; }
    public Deco deco(String id) { for (Deco d : decos) if (d.id.equals(id)) return d; return null; }
    public Duo duo(String id) { for (Duo d : duos) if (d.id.equals(id)) return d; return null; }
}
