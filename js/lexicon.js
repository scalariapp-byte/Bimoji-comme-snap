// Lexique des déclencheurs, entièrement local.
// Formes NORMALISÉES : minuscules, sans accents, apostrophes = espace.
// Entrée : "phrase" | "phrase|poids" | { re, w, neg } (regex sur un token) | { p, w, neg }
//   neg: false  -> jamais inversé par une négation (argot, interjections)
//   neg: 'xxx'  -> si nié, bascule vers l'intention xxx ("pas content" -> sad)

export const LEXICON = {
  hello: ['salut', 'coucou', 'bonjour|0.7', 'bonsoir', 'hello', 'hey', 'yo|0.7', 'wesh', 'hi|0.6', 'cc|0.7', 'ca va|0.6', 'quoi de neuf'],
  bye: ['a plus', 'a+', 'bye', 'ciao', 'a demain', 'a toute', 'see you', 'je file', 'je dois y aller', 'tchao'],
  morning: ['bonjour|0.5', 'bien dormi', 'reveille', 'je me leve', 'cafe', 'coffee', 'petit dej', 'good morning'],
  goodnight: ['bonne nuit', 'dodo', 'je vais dormir', 'je vais me coucher', 'good night', 'gn', 'fais de beaux reves', 'au lit'],
  tired: ['fatigue', 'creve', 'epuise', 'naze', 'tired', 'sommeil', 'je dors debout', 'ko|0.6'],
  bored: ['ennui', 'je m ennuie', 'flemme', 'la flemme', 'bof|0.7', 'boring', 'relou|0.6', 'chiant|0.7'],
  hungry: ['faim', 'j ai faim', 'la dalle', 'manger', 'bouffer', 'miam', 'pizza', 'burger', 'kebab', 'tacos', 'resto', 'hungry', 'on mange', 'grailler', 'sushi'],
  funny: [
    'trop drole', 'drole|0.8', 'mort de rire', 'je suis mort|0.7', 'funny', 'marrant', 'hilarant',
    { re: /^(ha){2,}h?$/, w: 1, neg: false }, { re: /^(hi){2,}$/, w: 0.8, neg: false },
    { re: /^(mdr|ptdr|xptdr|mdrr*)$/, w: 1, neg: false }, { re: /^(lol|lmao|rofl)$/, w: 1, neg: false },
    { re: /^x+d+$/, w: 0.9, neg: false }, { re: /^jpp+$/, w: 1, neg: false },
  ],
  ok: ['ok|0.9', 'okay', 'oki', 'd accord', 'dac', 'ca marche', 'carre', 'vas y', 'ouais|0.6', 'oui|0.6', 'yes|0.7', 'parfait', 'nickel', 'top|0.7', 'grave|0.5'],
  no: ['non|0.8', 'nope', 'jamais de la vie', 'hors de question', 'meme pas en reve', 'no way', 'nan|0.8'],
  thanks: ['merci', 'thanks', 'thx', 'mrc', 'merci beaucoup', 'trop gentil', 'c est gentil', 'thank you'],
  sorry: ['desole', 'dsl', 'pardon', 'sorry', 'excuse moi', 'mes excuses', 'my bad', 'oups'],
  congrats: ['bravo', 'felicitations', 'gg', 'bien joue', 'congrats', 'trop fort', 'chapeau', 'well done', 'tu geres'],
  proud: ['le boss', 'trop fort|0.6', 'ez', 'easy', 'le roi', 'la reine', 'king', 'queen', 'je suis le meilleur', 'facile', 'goat'],
  cool: ['style', 'stylee', 'trop classe', 'classe|0.7', 'cool', 'swag', 'frais', 'chill', 'tranquille|0.6', 'tkt'],
  surprised: ['quoi|0.4', 'omg', 'serieux', 'wow', 'choque', 'choquee', 'incroyable', 'nan mais', 'what', 'c est pas vrai', 'sans dec', 'dingue', 'ouf'],
  angry: [
    'enerve', 'venere', 'vnr', 'grr', 'j en ai marre', 'ca me saoule', 'saoule', 'rage', 'colere', 'furieux', 'furieuse',
    'agace', 'fache', 'pff|0.6', { re: /^grr+$/, w: 1, neg: false },
  ],
  sad: ['triste', 'pas bien', 'deprime', 'snif', 'sad', 'ca va pas', 'je pleure', 'dur|0.5', 'chagrin'],
  happy: [{ p: 'content', w: 0.8, neg: 'sad' }, { p: 'heureux', w: 0.8, neg: 'sad' }, { p: 'heureuse', w: 0.8, neg: 'sad' }, 'trop bien', 'genial', 'trop cool'],
  stress: ['stress', 'stresse', 'panique', 'j en peux plus', 'au secours', 'help', 'aide moi', 'galere', 'je suis dans la merde', 'exam', 'partiel', 'controle', 'bac', 'deadline'],
  late: ['j arrive', 'en retard', 'retard', 'je suis en route', 'dans 5 min', 'depeche', 'bouge toi', 't es ou', 'on t attend'],
  question: ['pourquoi', 'comment|0.5', 'hein', 'hmm', 'je me demande', 'tu penses', 't en penses quoi', 'c est quoi'],
  dunno: ['je sais pas', 'jsp', 'aucune idee', 'je sais plus', 'chais pas', 'idk', 'aucune id', 'tant pis', 'bah'],
  love: ['je t aime', 'jtm', 'love', 'amour', 'mon coeur', 'je t adore', 'bisou', 'bisous', 'calin', 'tu me manques', 'miss you', 'crush', 'trop beau', 'trop belle', 'magnifique', 'bebe|0.6'],
  miss: ['tu me manques', 'tu me manque', 'miss you', 'manque de toi', 'reviens'],
  kiss: ['bisou', 'bisous', 'kiss', 'smack', 'muah', 'bise'],
  you: ['toi|0.5', 'a toi', 'c est toi', 't es chaud', 't es chaude', 'je te vois', 'you', 'ton tour'],
  mystery: ['secret', 'discret', 'chut', 'incognito', 'personne le sait', 'mystere', 'en scred'],
  gaming: ['on joue', 'jouer', 'game', 'gaming', 'fortnite', 'valo', 'minecraft', 'ps5', 'xbox', 'switch|0.6', 'manette', 'ranked', 'call of', 'fifa', 'lol game'],
  birthday: ['bon anniversaire', 'joyeux anniversaire', 'anniversaire', 'anniv', 'happy birthday', 'hbd', 'bon anniv', 'joyeux anniv'],
  christmas: ['noel', 'joyeux noel', 'merry christmas', 'christmas', 'sapin', 'pere noel', 'cadeaux|0.6', 'reveillon|0.6'],
  newyear: ['bonne annee', 'happy new year', 'nouvel an', 'meilleurs voeux', 'bonne annee 2027'],
  halloween: ['halloween', 'bouh', 'citrouille', 'sorciere', 'zombie', 'trick or treat', 'peur|0.6'],
  valentine: ['saint valentin', 'valentin', 'valentine'],
  party: ['soiree', 'fete', 'teuf', 'party', 'on sort', 'boite', 'apero', 'on fait la fete', 'ce soir on', 'sante', 'cheers'],
  music: ['musique', 'concert', 'fete de la musique', 'playlist', 'chanson', 'festival'],
  travel: ['vacances', 'aeroport', 'avion', 'voyage', 'valise', 'je pars', 'decollage', 'holidays', 'roadtrip', 'plage'],
  football: ['foot', 'match', 'but|0.6', 'goal', 'coupe du monde', 'world cup', 'allez les bleus', 'psg', 'om', 'mbappe', 'penalty'],
  rain: ['il pleut', 'pluie', 'parapluie', 'orage', 'il flotte', 'rain', 'raining', 'trempe'],
  snow: ['il neige', 'neige', 'snow', 'bonhomme de neige', 'ski'],
  cold: ['froid', 'ca caille', 'il caille', 'je gele', 'glacial', 'cold', 'freezing'],
  hot: ['chaud|0.6', 'canicule', 'il fait chaud', 'cuit', 'hot', 'on creve de chaud', 'je fonds'],
  sunny: ['soleil', 'beau temps', 'sunny', 'il fait beau'],
};

// Emojis / émoticônes : lus sur le texte brut, jamais niés.
export const EMOJI = {
  funny: ['😂', '🤣', '😹', 'xD', 'XD'],
  miss: ['🥺'],
  love: ['❤', '😍', '🥰', '😘', '💕', '💖', '<3'],
  kiss: ['😘', '💋'],
  sad: ['😢', '😭', '🥺', ':('],
  angry: ['😡', '🤬', '😤'],
  surprised: ['😱', '😮', '😲', '🤯', '!?', '?!'],
  question: ['🤔'],
  dunno: ['🤷'],
  ok: ['👍', '👌', '🆗'],
  thanks: ['🙏'],
  congrats: ['👏', '🏆', '🎉'],
  cool: ['😎', '🆒'],
  tired: ['🥱', '😩'],
  goodnight: ['😴', '🌙', '💤'],
  hello: ['👋'],
  hungry: ['🍕', '🍔', '🌮', '🍟', '🤤'],
  birthday: ['🎂', '🥳', '🎁'],
  christmas: ['🎄', '🎅'],
  halloween: ['🎃', '👻'],
  party: ['🍾', '🥂', '🪩', '🍻'],
  gaming: ['🎮', '🕹'],
  football: ['⚽'],
  travel: ['✈', '🏖', '🧳'],
  rain: ['🌧', '☔'],
  snow: ['❄', '☃'],
  hot: ['🥵', '🔥'],
  sunny: ['☀', '🌞'],
  music: ['🎵', '🎶', '🎧'],
  stress: ['😰', '😬'],
  mystery: ['🤫', '🥷'],
  you: ['🫵', '👉'],
};

// Abréviations SMS -> tokens. Appliqué après tokenisation.
export const SMS = {
  jai: ['j', 'ai'], chui: ['je', 'suis'], jsuis: ['je', 'suis'], chuis: ['je', 'suis'],
  slt: ['salut'], bjr: ['bonjour'], bsr: ['bonsoir'], mrc: ['merci'], mci: ['merci'],
  jtm: ['je', 't', 'aime'], jtd: ['je', 't', 'adore'], anniv: ['anniversaire'],
  ptn: ['putain'], stp: ['s', 'il', 'te', 'plait'], tqt: ['tkt'], jte: ['je', 'te'],
  cmt: ['comment'], pk: ['pourquoi'], pq: ['pourquoi'], pcq: ['parce', 'que'],
  bcp: ['beaucoup'], tjr: ['toujours'], tjrs: ['toujours'], dodo: ['dodo'],
  bn: ['bonne', 'nuit'], aprem: ['apres', 'midi'], venere: ['venere'],
};

// Tokens qui inversent le sens du mot-clé qui suit (dans la même proposition).
export const NEGATORS = new Set(['pas', 'jamais', 'plus', 'not', 'dont', 'never', 'aucun', 'aucune']);
