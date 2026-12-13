package app.bimoji.engine;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;

/** Signaux extérieurs (heure, calendrier), portage de js/context.js. Horloge locale uniquement. */
public final class Ctx {
    private Ctx() {}

    public static LinkedHashMap<String, Double> time(LocalDateTime d) {
        double h = d.getHour() + d.getMinute() / 60.0;
        int day = d.getDayOfWeek().getValue() % 7; // 0 = dimanche, comme JS
        LinkedHashMap<String, Double> t = new LinkedHashMap<>();
        if (h >= 5 && h < 11) t.put("morning", h < 9 ? 1.0 : 0.6);
        else if (h >= 11 && h < 14) t.put("midday", 1.0);
        else if (h >= 14 && h < 18) t.put("afternoon", 1.0);
        else if (h >= 18 && h < 22.5) t.put("evening", 1.0);
        else t.put("night", 1.0);
        if (day == 0 || day == 6) t.put("weekend", 0.6);
        if ((day == 5 || day == 6) && h >= 18) t.put("fridayNight", 1.0);
        return t;
    }

    static double ramp(LocalDate today, int month, int dayOfMonth, int before, int after) {
        int y = today.getYear();
        for (int yy = y - 1; yy <= y + 1; yy++) {
            long diff = ChronoUnit.DAYS.between(today, LocalDate.of(yy, month, dayOfMonth));
            if (diff >= -after && diff <= before)
                return diff <= 0 ? 1 : Math.round((1 - ((double) diff / (before + 1)) * 0.6) * 100) / 100.0;
        }
        return 0;
    }

    /** @param myBirthday / friendBirthday au format AAAA-MM-JJ, ou null */
    public static LinkedHashMap<String, Double> calendar(LocalDate d, String myBirthday, String friendBirthday) {
        LinkedHashMap<String, Double> t = new LinkedHashMap<>();
        add(t, "christmas", ramp(d, 12, 25, 24, 1));
        add(t, "newyear", ramp(d, 12, 31, 3, 2));
        add(t, "halloween", ramp(d, 10, 31, 10, 0));
        add(t, "valentine", ramp(d, 2, 14, 6, 0));
        add(t, "musicday", ramp(d, 6, 21, 1, 0));
        int md = d.getMonthValue() * 100 + d.getDayOfMonth();
        if (md >= 701 && md <= 831) add(t, "summer", 0.6);
        String iso = d.toString();
        if (iso.compareTo("2026-06-11") >= 0 && iso.compareTo("2026-07-19") <= 0) add(t, "worldcup", 1);
        if (sameDay(friendBirthday, iso)) add(t, "birthdayFriend", 1);
        if (sameDay(myBirthday, iso)) add(t, "birthdayMe", 1);
        return t;
    }

    private static boolean sameDay(String b, String iso) { return b != null && b.length() >= 10 && b.substring(5).equals(iso.substring(5)); }
    private static void add(Map<String, Double> t, String k, double v) { if (v > 0) t.put(k, Math.max(t.containsKey(k) ? t.get(k) : 0, v)); }

    /** Météo choisie à la main dans l'app (pas de permission Internet). */
    public static LinkedHashMap<String, Double> weather(String w) {
        LinkedHashMap<String, Double> t = new LinkedHashMap<>();
        if (w == null) return t;
        switch (w) {
            case "rain": t.put("rain", 1.0); break;
            case "snow": t.put("snow", 1.0); t.put("cold", 0.8); break;
            case "sunny": t.put("sunny", 1.0); break;
            case "hot": t.put("hot", 1.0); t.put("sunny", 0.8); break;
            case "cold": t.put("cold", 1.0); break;
        }
        return t;
    }

    @SafeVarargs
    public static LinkedHashMap<String, Double> merge(Map<String, Double>... sets) {
        LinkedHashMap<String, Double> out = new LinkedHashMap<>();
        for (Map<String, Double> s : sets) for (Map.Entry<String, Double> e : s.entrySet()) add(out, e.getKey(), e.getValue());
        return out;
    }

    public static boolean isWeekendDay(DayOfWeek d) { return d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY; }
}
