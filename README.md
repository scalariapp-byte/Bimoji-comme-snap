# Les Vents d'Aerith

Jeu 3D de montgolfière (Three.js) pour Android, empaqueté avec Capacitor.

- `index.html` : le jeu complet (version web).
- `tools/build-www.mjs` : copie le jeu dans `www/` avec Three.js et la police en local (jeu hors ligne).
- `tools/make-icons.cjs` : génère les icônes Android.
- `android/` : projet Android (paysage, plein écran).
- `.claude/skills/mobile-game-dev/` : le Mobile Game Playbook (MIT, Ahmad1765/claude-mobile-game-playbook).

## Construire l'APK

Il faut Node 22+, le JDK 21 et le SDK Android (plateforme 36).

    npm install
    npm run apk        # → android/app/build/outputs/apk/debug/app-debug.apk
