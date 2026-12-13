package app.bimoji.engine;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Analyse d'intention 100 % locale, portage exact de js/nlp.js.
 * Le texte n'est ni stocké ni envoyé : il est lu, scoré, oublié.
 */
public final class Nlp {
    public static final class Token { public final String t; public final int clause; Token(String t, int c) { this.t = t; this.clause = c; } }
    public static final class Match {
        public final String intent, label, kind; public final double w; public final boolean negated;
        Match(String i, String l, String k, double w, boolean n) { intent = i; label = l; kind = k; this.w = w; negated = n; }
    }
    public static final class Analysis {
        public final LinkedHashMap<String, Double> intents = new LinkedHashMap<>();
        public final List<Match> matches = new ArrayList<>();
        public final List<String> tokens = new ArrayList<>();
    }

    private static final Pattern MARKS = Pattern.compile("[\\u0300-\\u036f]");
    private static final Pattern QUOTES = Pattern.compile("[’‘`´]");
    private static final Pattern REPEAT = Pattern.compile("(\\p{L})\\1{2,}");
    private static final Pattern CLAUSES = Pattern.compile("[.!?,;:\\n]+");
    private static final Pattern WORDS = Pattern.compile("[^a-z0-9+]+");
    // Espaces au sens de JS (\s Unicode), listés explicitement : Android (ICU) refuse UNICODE_CHARACTER_CLASS.
    private static final Pattern TYPING_DONE = Pattern.compile("[\\s\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF.!?,;:]$");

    private final Data data;
    public Nlp(Data data) { this.data = data; }

    public static String normalize(String text) {
        String t = Normalizer.normalize(text.toLowerCase(java.util.Locale.ROOT), Normalizer.Form.NFD);
        t = MARKS.matcher(t).replaceAll("");
        t = QUOTES.matcher(t).replaceAll("'");
        return REPEAT.matcher(t).replaceAll("$1");
    }

    public List<Token> tokenize(String text) {
        List<Token> out = new ArrayList<>();
        String[] clauses = CLAUSES.split(normalize(text), -1);
        for (int ci = 0; ci < clauses.length; ci++) {
            for (String raw : WORDS.split(clauses[ci].replace('\'', ' '), -1)) {
                if (raw.isEmpty()) continue;
                String[] exp = data.sms.get(raw);
                if (exp == null) out.add(new Token(raw, ci));
                else for (String t : exp) out.add(new Token(t, ci));
            }
        }
        return out;
    }

    public static int editDistance(String a, String b) {
        int[][] d = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i <= a.length(); i++) d[i][0] = i;
        for (int j = 0; j <= b.length(); j++) d[0][j] = j;
        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                d[i][j] = Math.min(Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1), d[i - 1][j - 1] + cost);
                if (i > 1 && j > 1 && a.charAt(i - 1) == b.charAt(j - 2) && a.charAt(i - 2) == b.charAt(j - 1))
                    d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
        return d[a.length()][b.length()];
    }

    static double fuzzyEq(String tok, String kw) {
        if (tok.equals(kw)) return 1;
        int max = kw.length() >= 8 ? 2 : kw.length() >= 5 ? 1 : 0;
        if (max == 0 || Math.abs(tok.length() - kw.length()) > max) return 0;
        return editDistance(tok, kw) <= max ? 0.85 : 0;
    }

    private boolean negatedAt(List<Token> tokens, int start) {
        int clause = tokens.get(start).clause;
        for (int k = start - 1; k >= Math.max(0, start - 3); k--) {
            if (tokens.get(k).clause != clause) break;
            if (data.negators.contains(tokens.get(k).t)) return true;
        }
        return false;
    }

    public Analysis analyze(String text) {
        Analysis a = new Analysis();
        List<Token> tokens = tokenize(text);
        int n = tokens.size();
        boolean typingLast = n > 0 && !TYPING_DONE.matcher(text).find();

        for (Data.Entry e : data.entries) {
            if (e.re != null) {
                for (int i = 0; i < n; i++) {
                    if (e.re.matcher(tokens.get(i).t).find())
                        a.matches.add(new Match(e.intent, tokens.get(i).t, "argot", e.w * recency(i + 1, n), e.neg && negatedAt(tokens, i)));
                }
                continue;
            }
            int L = e.toks.length;
            for (int i = 0; i + L <= n; i++) {
                double q = 1; boolean partial = false;
                for (int k = 0; k < L && q != 0; k++) {
                    String tok = tokens.get(i + k).t, kw = e.toks[k];
                    double s = fuzzyEq(tok, kw);
                    if (s == 0 && i + k == n - 1 && k == L - 1 && typingLast && tok.length() >= 4 && kw.startsWith(tok)) { s = 0.6; partial = true; }
                    if (k > 0 && tokens.get(i + k).clause != tokens.get(i).clause) s = 0;
                    q *= s;
                }
                if (q == 0) continue;
                boolean negated = e.neg && negatedAt(tokens, i);
                String kind = partial ? "préfixe" : q < 1 ? "faute" : L > 1 ? "phrase" : "mot";
                String target = negated && e.negTo != null ? e.negTo : e.intent;
                a.matches.add(new Match(target, e.label, kind, e.w * q * recency(i + L, n), negated && e.negTo == null));
            }
        }

        for (java.util.Map.Entry<String, String[]> em : data.emoji.entrySet()) {
            for (String s : em.getValue()) {
                int at = text.lastIndexOf(s);
                if (at >= 0) a.matches.add(new Match(em.getKey(), s, "emoji", 0.95 * (0.6 + 0.4 * ((double) (at + s.length()) / text.length())), false));
            }
        }

        for (Match m : a.matches) {
            if (m.negated) continue;
            Double prev = a.intents.get(m.intent);
            a.intents.put(m.intent, 1 - (1 - (prev == null ? 0 : prev)) * (1 - Math.min(1, m.w) * 0.9));
        }
        for (java.util.Map.Entry<String, Double> en : a.intents.entrySet())
            en.setValue(Math.round(Math.min(1, en.getValue() / 0.9) * 1000) / 1000.0);
        for (Token t : tokens) a.tokens.add(t.t);
        return a;
    }

    private static double recency(int end, int n) { return 0.6 + 0.4 * (n != 0 ? (double) end / n : 1); }
}
