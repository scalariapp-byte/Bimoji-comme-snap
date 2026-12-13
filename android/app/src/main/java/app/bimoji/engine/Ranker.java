package app.bimoji.engine;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

/** score = texte + 0,35 × contexte ; portage exact de js/ranker.js. */
public final class Ranker {
    public static final double CTX_WEIGHT = 0.35, MIN_TEXT = 0.3, ADDON = 0.85;
    public static final double EXTRA_BONUS = 0.03;
    public static final int MAX_EXTRAS = 5;

    /** Recette d'un sticker : pose (+ décor) (+ légende), ou scène à deux. */
    public static final class Recipe {
        public final String duo, deco, caption; public final int tile; public String extra; public double score, why_text, why_ctx;
        Recipe(int tile, String deco, String caption, String duo) { this.tile = tile; this.deco = deco; this.caption = caption; this.duo = duo; }
        public boolean isDuo() { return duo != null; }
        public boolean isExtra() { return extra != null; }
        public String key() { return extra != null ? "x:" + extra : duo != null ? duo : tile + "|" + (deco == null ? "" : deco) + "|" + (caption == null ? "" : caption); }
        public static Recipe extra(String id) { Recipe r = new Recipe(0, null, null, null); r.extra = id; return r; }
        public static Recipe parse(String key) {
            if (key.startsWith("x:")) return extra(key.substring(2));
            if (!key.contains("|")) return new Recipe(0, null, null, key);
            String[] p = key.split("\\|", -1);
            return new Recipe(Integer.parseInt(p[0]), p[1].isEmpty() ? null : p[1], p[2].isEmpty() ? null : p[2], null);
        }
    }

    private final Data data;
    public Ranker(Data data) { this.data = data; }

    static double dot(Map<String, Double> w, Map<String, Double> signal) {
        double s = 0;
        for (Map.Entry<String, Double> e : w.entrySet()) { Double v = signal.get(e.getKey()); if (v != null && v != 0) s += e.getValue() * v; }
        return s;
    }
    @SafeVarargs
    static double maxDot(Map<String, Double> signal, Map<String, Double>... sets) {
        LinkedHashSet<String> keys = new LinkedHashSet<>();
        for (Map<String, Double> w : sets) keys.addAll(w.keySet());
        double s = 0;
        for (String k : keys) {
            Double v = signal.get(k);
            if (v == null || v == 0) continue;
            double m = Double.NEGATIVE_INFINITY;
            for (Map<String, Double> w : sets) m = Math.max(m, w.containsKey(k) ? w.get(k) : 0);
            s += m * v;
        }
        return s;
    }
    private static final Map<String, Double> EMPTY = new LinkedHashMap<>();
    private static Map<String, Double> scale(Map<String, Double> w) {
        if (w == null) return EMPTY;
        LinkedHashMap<String, Double> o = new LinkedHashMap<>();
        for (Map.Entry<String, Double> e : w.entrySet()) o.put(e.getKey(), e.getValue() * ADDON);
        return o;
    }

    public List<Recipe> rank(Map<String, Double> text, Map<String, Double> ctx, boolean typing, boolean hasFriend, int limit) {
        List<Recipe> out = new ArrayList<>();
        if (typing && text.isEmpty()) return out;

        List<Data.Deco> decos = new ArrayList<>();
        for (Data.Deco d : data.decos)
            if (typing ? dot(d.intW, text) > 0 || (!d.topical && dot(d.ctx, ctx) > 0) : dot(d.ctx, ctx) > 0) decos.add(d);
        List<Data.Caption> caps = new ArrayList<>();
        if (typing) for (Data.Caption c : data.captions) if (dot(c.intW, text) > 0) caps.add(c);

        for (Data.Tile tile : data.tiles) {
            List<Data.Deco> D = new ArrayList<>(); D.add(null);
            for (Data.Deco d : decos) if (d.compat.contains(tile.id)) D.add(d);
            List<Data.Caption> Cs = new ArrayList<>(); Cs.add(null);
            for (Data.Caption c : caps) if (c.compat.contains(tile.id)) Cs.add(c);
            List<Recipe> best = new ArrayList<>();
            for (Data.Deco d : D) {
                for (Data.Caption c : Cs) {
                    double t = maxDot(text, tile.intW, scale(d == null ? null : d.intW), scale(c == null ? null : c.intW));
                    double x = maxDot(ctx, d == null ? EMPTY : d.ctx);
                    if (typing && t < MIN_TEXT) continue;
                    double fits = d != null ? Math.min(1, dot(d.intW, text)) : 0;
                    Recipe r = new Recipe(tile.id, d == null ? null : d.id, c == null ? null : c.text, null);
                    r.score = typing ? t + CTX_WEIGHT * x + (c != null ? 0.06 : 0) + 0.25 * fits : x + 0.05 * tile.pop;
                    r.why_text = t; r.why_ctx = x;
                    best.add(r);
                }
            }
            best.sort((a, b) -> Double.compare(b.score, a.score));
            int keep = typing ? 2 : D.size(); // tiroir : la pose nue + chaque décor actif
            out.addAll(best.subList(0, Math.min(keep, best.size())));
        }

        if (hasFriend) {
            for (Data.Duo duo : data.duos) {
                double t = dot(duo.intW, text), x = dot(duo.ctx, ctx);
                if (typing && t < MIN_TEXT) continue;
                Recipe r = new Recipe(0, null, null, duo.id);
                r.score = typing ? t + CTX_WEIGHT * x + 0.15 : x + 0.03;
                r.why_text = t; r.why_ctx = x;
                out.add(r);
            }
        }

        // Stickers bonus : en frappe, seulement s'ils collent au texte, les MAX_EXTRAS meilleurs.
        List<Recipe> extras = new ArrayList<>();
        for (Data.Extra e : data.extras) {
            double t = dot(e.intW, text);
            if (typing && t < MIN_TEXT) continue;
            Recipe r = Recipe.extra(e.id);
            r.score = typing ? t + EXTRA_BONUS : 0;
            r.why_text = t;
            extras.add(r);
        }
        if (typing) {
            extras.sort((a, b) -> Double.compare(b.score, a.score));
            if (extras.size() > MAX_EXTRAS) extras = new ArrayList<>(extras.subList(0, MAX_EXTRAS));
        }
        out.addAll(extras);

        out.sort((a, b) -> Double.compare(b.score, a.score));
        if (!typing) return out;
        Map<String, Integer> perDeco = new HashMap<>();
        List<Recipe> res = new ArrayList<>();
        for (Recipe r : out) {
            if (r.deco != null) {
                int c = perDeco.containsKey(r.deco) ? perDeco.get(r.deco) + 1 : 1;
                perDeco.put(r.deco, c);
                if (c > 3) continue;
            }
            res.add(r);
            if (res.size() >= limit) break;
        }
        return res;
    }
}
