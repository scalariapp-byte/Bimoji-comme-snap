# Bimoji : stickers contextuels façon Bitmoji, 100 % local

Chat web où des stickers de **ton** avatar apparaissent au-dessus du clavier pendant que tu tapes, avant l'envoi.

## Lancer

```bash
python3 -m http.server 8080   # puis http://localhost:8080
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
