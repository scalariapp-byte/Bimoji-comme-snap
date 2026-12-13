// Signaux extérieurs : heure, calendrier, météo, lieu.
// Chaque signal est un tag pondéré 0..1. L'heure et le calendrier sont calculés
// sur l'horloge locale. La météo est optionnelle et nécessite l'accord explicite
// de l'utilisateur (seule requête réseau de l'app, coordonnées arrondies).

export function timeSignals(d) {
  const h = d.getHours() + d.getMinutes() / 60;
  const day = d.getDay(); // 0 = dimanche
  const tags = {};
  if (h >= 5 && h < 11) tags.morning = h < 9 ? 1 : 0.6;
  else if (h >= 11 && h < 14) tags.midday = 1;
  else if (h >= 14 && h < 18) tags.afternoon = 1;
  else if (h >= 18 && h < 22.5) tags.evening = 1;
  else tags.night = 1;
  if (day === 0 || day === 6) tags.weekend = 0.6;
  if ((day === 5 || day === 6) && h >= 18) tags.fridayNight = 1;
  return tags;
}

const md = (d) => (d.getMonth() + 1) * 100 + d.getDate(); // 1225 = 25 décembre

// Montée progressive vers le jour J : strength = 1 le jour même.
function ramp(d, peakMonth, peakDay, daysBefore, daysAfter = 0) {
  const y = d.getFullYear();
  const today = new Date(y, d.getMonth(), d.getDate());
  for (const yy of [y - 1, y, y + 1]) {
    const peak = new Date(yy, peakMonth - 1, peakDay);
    const diff = Math.round((peak - today) / 86400000);
    if (diff >= -daysAfter && diff <= daysBefore) return diff <= 0 ? 1 : Math.round((1 - (diff / (daysBefore + 1)) * 0.6) * 100) / 100;
  }
  return 0;
}

// Grands événements datés (à mettre à jour chaque année).
export const EVENTS = [
  { tag: 'worldcup', from: '2026-06-11', to: '2026-07-19', label: 'Coupe du monde' },
];

export function calendarSignals(d, { myBirthday, friendBirthday } = {}) {
  const tags = {};
  const add = (k, v) => { if (v > 0) tags[k] = Math.max(tags[k] || 0, v); };
  add('christmas', ramp(d, 12, 25, 24, 1));
  add('newyear', ramp(d, 12, 31, 3, 2));
  add('halloween', ramp(d, 10, 31, 10));
  add('valentine', ramp(d, 2, 14, 6));
  add('musicday', ramp(d, 6, 21, 1));
  const m = md(d);
  if (m >= 701 && m <= 831) add('summer', 0.6);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (const ev of EVENTS) if (iso >= ev.from && iso <= ev.to) add(ev.tag, 1);
  const sameDay = (b) => b && b.slice(5) === iso.slice(5); // "AAAA-MM-JJ"
  if (sameDay(friendBirthday)) add('birthdayFriend', 1);
  if (sameDay(myBirthday)) add('birthdayMe', 1);
  return tags;
}

// Codes météo WMO (Open-Meteo) -> tags.
export function weatherTags(code, tempC) {
  const tags = {};
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) tags.rain = 1;
  if ([71, 73, 75, 77, 85, 86].includes(code)) tags.snow = 1;
  if (code <= 1) tags.sunny = 0.8;
  if (tempC != null && tempC <= 4) tags.cold = tempC <= 0 ? 1 : 0.7;
  if (tempC != null && tempC >= 28) tags.hot = tempC >= 32 ? 1 : 0.7;
  return tags;
}

export async function fetchWeather(lat, lon, fetchImpl = fetch) {
  // ~11 km de précision : suffisant pour la météo, moins identifiant.
  const la = lat.toFixed(1), lo = lon.toFixed(1);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code`;
  const r = await fetchImpl(url);
  if (!r.ok) throw new Error(`météo HTTP ${r.status}`);
  const j = await r.json();
  return { code: j.current.weather_code, temp: j.current.temperature_2m, tags: weatherTags(j.current.weather_code, j.current.temperature_2m) };
}

export function mergeTags(...sets) {
  const out = {};
  for (const s of sets) for (const [k, v] of Object.entries(s || {})) out[k] = Math.max(out[k] || 0, v);
  return out;
}

export const TAG_LABELS = {
  morning: '☀️ Matin', midday: '🍽️ Midi', afternoon: '🌤️ Après-midi', evening: '🌆 Soirée', night: '🌙 Nuit',
  weekend: '🛋️ Week-end', fridayNight: '🎉 Vendredi/samedi soir', christmas: '🎄 Noël', newyear: '🥂 Nouvel an',
  halloween: '🎃 Halloween', valentine: '💘 Saint-Valentin', musicday: '🎶 Fête de la musique', summer: '🏖️ Été',
  worldcup: '⚽ Coupe du monde', birthdayFriend: '🎂 Anniv de ton ami', birthdayMe: '🎂 Ton anniv', rain: '🌧️ Pluie',
  snow: '❄️ Neige', cold: '🥶 Froid', hot: '🥵 Chaud', sunny: '😎 Soleil', airport: '✈️ Aéroport',
};
