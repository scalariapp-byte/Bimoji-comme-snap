package app.bimoji;

import android.content.Context;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;

/** Petites aides d'interface (pas de XML, pas de dépendance). */
final class Ui {
    private Ui() {}
    static final int BG = 0xFF121016, KEY = 0xFF2A2535, KEY_DOWN = 0xFF4A4060, SPECIAL = 0xFF1E1A28, ACCENT = 0xFF8B5CF6, TEXT = 0xFFF1EDF8, MUTED = 0xFF9A90AD;

    static int dp(Context c, float v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    static Drawable round(int color, float radiusPx) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color); g.setCornerRadius(radiusPx);
        return g;
    }

    static Drawable pressable(Context c, int color, int pressed) {
        StateListDrawable s = new StateListDrawable();
        s.addState(new int[]{android.R.attr.state_pressed}, round(pressed, dp(c, 8)));
        s.addState(new int[]{}, round(color, dp(c, 8)));
        return s;
    }
}
