# Bimoji : stickers contextuels façon Bitmoji, 100 % local

Tes stickers proposés pendant que tu tapes, **dans n'importe quelle app de chat** (WhatsApp, Messages, Instagram, Telegram…).

## App Android (APK)

`dist/Bimoji.apk` : un **panneau de stickers** qui s'ajoute à côté de ton clavier habituel, un **éditeur d'avatar** et un écran de réglages.

Aucune app tierce ne peut ajouter de bouton *dans* Gboard ou le clavier Samsung. Bimoji est donc un « clavier » Android sans lettres : tu tapes avec ton clavier normal, tu bascules sur Bimoji avec sa touche 🌐 / ⌨ (comme pour le panneau emoji), et le bouton **ABC** te ramène à ton clavier. À l'ouverture, Bimoji lit le texte déjà tapé dans le champ et propose les stickers qui vont avec.

1. Installe `Bimoji.apk` (autorise l'installation depuis ton navigateur ou ton gestionnaire de fichiers).
2. Ouvre Bimoji → **Activer Bimoji dans les réglages**. Garde ton clavier habituel par défaut.
3. **Personnaliser mes Bimoji (style peint)** : garde le dessin peint de la planche et recolore teint, cheveux et sourcils, sweat, néons et fond : 1 730 560 combinaisons, plus des couleurs libres. Pour changer la forme (visage, coupe, lunettes…), **Avatar style dessin** : 378 options, ~3,5 × 10³⁴ combinaisons, rendu vectoriel plus simple.
4. Dans n'importe quelle app : écris `mdr`, `jai faim`, `bonne nuit`… avec ton clavier, bascule sur Bimoji (Gboard : 🌐 ou appui long sur espace), touche un sticker, puis **ABC**.

Envoi : si le champ accepte les images du clavier (API « commit content », celle de Gboard), le sticker est inséré directement. Sinon, Bimoji ouvre le partage Android vers l'app en cours (selon l'app, il faudra rechoisir la conversation).

- **Aucune permission** : pas d'Internet, pas de localisation. Le texte est analysé et oublié sur place ; les champs mot de passe sont ignorés.
- Météo et aéroport se règlent à la main pour la journée (sans réseau, impossible de les deviner).
- Friendmojis : Bimoji ne sait pas à qui tu écris. Tu choisis l'ami avec le bouton 👥 du panneau ; ses poses viennent de l'avatar que tu lui crées ou de sa planche 4×4.
- L'éditeur d'avatar est la page `avatar.html` du dépôt, embarquée dans l'APK (tâche Gradle `copyAvatarEditor`) et servie dans une WebView sous une adresse locale : aucune requête réseau.

### Compiler

```bash
node tools/export-data.mjs android/app/src/main/assets android/app/src/test/resources   # lexique + pack -> JSON + jeu de référence
python3 -m http.server 8765 & node tools/render-overlays.cjs android/app/src/main/assets   # décors SVG -> PNG (puis conversion WebP, voir historique)
cd android && ./gradlew :app:testDebugUnitTest :app:assembleRelease                  # nécessite le SDK Android (platform 35, build-tools 35)
```

`ParityTest` vérifie que le moteur Java classe **exactement** comme le moteur web (250 cas, ordre et scores). `android/sink` est une app de test qui accepte les images du clavier.

`android/keystore/bimoji-dev.jks` est une clé de développement versionnée exprès : chaque build peut mettre à jour l'app déjà installée. Ne pas l'utiliser pour publier sur un store.

## Démo web (même moteur)

Chat web où des stickers de **ton** avatar apparaissent au-dessus du clavier pendant que tu tapes, avant l'envoi.

## Lancer

```bash
python3 -m http.server 8080   # puis http://localhost:8080 (éditeur : /avatar.html)
npm test                      # 9 tests du moteur (node --test, aucune dépendance)
```

Ouvre « Alex », tape `mdr`, `jai faaaim`, `bon anniv`, `il pleut`, `j'ai pas faim`. Le panneau « Coulisses » montre les tokens, les déclencheurs, les intentions, les signaux actifs et le calcul de chaque score.

## Architecture

| Fichier | Rôle |
|---|---|
| `js/lexicon.js` | Déclencheurs FR/EN : phrases, argot (regex), emojis, abréviations SMS, négateurs |
| `js/nlp.js` | Normalisation (accents, `faaaim`→`faim`), propositions, tolérance aux fautes (Damerau-Levenshtein, 0/1/2 selon la longueur), mot en cours de frappe (préfixe), négation dans la même proposition, récence, agrégation par OU bruité |
| `js/context.js` | Heure (matin/midi/soir/nuit, vendredi soir), calendrier (Noël, nouvel an, Halloween, Saint-Valentin, fête de la musique, Coupe du monde, anniversaires), météo Open-Meteo **opt-in** |
| `js/pack.js` | 16 poses (ta planche 4x4) + décors contextuels (bonnet, pluie, confettis…) + légendes + scènes à deux |
| `js/ranker.js` | `score = texte + 0,35 × contexte` (+ bonus décor qui illustre le texte, + bonus Friendmoji) |
| `js/render.js` | Recompose un sticker depuis sa recette `{pose, décor, légende}` ou `{duo}` |
| `js/restyle.js`, `peint.html`, `js/paint-editor.js` | Style peint : recoloration zone par zone des 16 vignettes peintes (ombres et reflets gardés) |
| `tools/build-masks.py` | Calcule une fois les masques cheveux / peau / sweat / fond de la planche (`assets/pack/masks`) |
| `js/extras.js`, `tools/cut-extras.py` | 150 stickers bonus découpés dans tes planches (GG, EZ, SUS, BRUH, RIP…), proposés selon le message |
| `js/avatar.js` | Avatar vectoriel paramétrique : 40 catégories, 378 options, 16 poses + portrait, ancrage des chapeaux |
| `js/avatar-pack.js` | Rend les 16 poses et les calques de décor de l'avatar en images (pack utilisable comme une planche) |
| `avatar.html`, `js/editor.js` | Éditeur d'avatar (web et Android) |
| `js/slicer.js` | Découpe une planche 4x4 dans le navigateur (import du pack d'un ami) |

### Les 3 niveaux

1. **Texte, sur l'appareil** : analyse à chaque frappe, aucune requête réseau. Rien ne s'affiche sans déclencheur.
2. **Signaux extérieurs** : l'heure et le calendrier viennent de l'horloge locale ; la météo n'est chargée qu'après un clic (coordonnées arrondies à ~11 km). L'aéroport est **simulé** : le détecter vraiment demande une base de lieux.
3. **Friendmojis** : si l'ami a un pack, les scènes à deux sont composées depuis *sa* planche et la tienne (pose miroir face à face). Le jour de son anniversaire, la scène d'anniversaire passe en tête.

Un sticker envoyé est stocké comme **recette**, pas comme image : il se redessine avec le pack actuel de chacun.

## Limites connues

- Le moteur repose sur un lexique : il ne comprend pas l'ironie, et une phrase inconnue ne déclenche rien. Pour l'étendre, ajoute des entrées dans `js/lexicon.js`.
- L'import d'un pack ami suppose une planche 4x4 dans **le même ordre de poses** que `assets/pack/planche.png`.
- Les positions des chapeaux (`hat` dans `pack.js`) sont calées à la main sur ta planche.
- Dans la démo, Alex et Sam réutilisent ta planche. L'anniversaire d'Alex est fixé au jour du premier lancement, pour montrer le Friendmoji d'anniversaire.
