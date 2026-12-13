package app.bimoji.engine;

import static org.junit.Assert.assertEquals;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.List;

/** La version Java doit classer exactement comme la version web (fixtures générées par tools/export-data.mjs). */
public class ParityTest {
    private static String read(String p) throws Exception { return new String(Files.readAllBytes(Paths.get(p)), StandardCharsets.UTF_8); }

    private static LinkedHashMap<String, Double> map(JSONArray a) throws Exception {
        LinkedHashMap<String, Double> m = new LinkedHashMap<>();
        for (int i = 0; i < a.length(); i++) m.put(a.getJSONArray(i).getString(0), a.getJSONArray(i).getDouble(1));
        return m;
    }

    @Test public void sameRankingAsWeb() throws Exception {
        Data data = new Data(read("src/main/assets/bimoji.json"));
        Nlp nlp = new Nlp(data);
        Ranker ranker = new Ranker(data);
        JSONArray cases = new JSONArray(read("src/test/resources/fixtures.json"));
        for (int i = 0; i < cases.length(); i++) {
            JSONObject c = cases.getJSONObject(i);
            LinkedHashMap<String, Double> ctx = map(c.getJSONArray("ctx"));
            boolean friend = c.getBoolean("hasFriend");
            LinkedHashMap<String, Double> intents;
            String label;
            if (c.optBoolean("drawer")) { intents = new LinkedHashMap<>(); label = "tiroir " + ctx; }
            else {
                intents = nlp.analyze(c.getString("text")).intents;
                label = c.getString("text") + " " + ctx + " ami=" + friend;
                assertEquals("intentions: " + label, map(c.getJSONArray("intents")), intents);
            }
            List<Ranker.Recipe> got = ranker.rank(intents, ctx, !c.optBoolean("drawer"), friend, 10);
            JSONArray want = c.getJSONArray("top");
            assertEquals("taille: " + label, want.length(), got.size());
            for (int k = 0; k < want.length(); k++) {
                assertEquals("rang " + k + ": " + label, want.getJSONArray(k).getString(0), got.get(k).key());
                assertEquals("score " + k + ": " + label, want.getJSONArray(k).getDouble(1), got.get(k).score, 1e-5);
            }
        }
    }
}
