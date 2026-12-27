'use strict';
// ===================== CŒUR : OUTILS, ÉTAT, ARGENT, SAUVEGARDES =====================
let S = null;          // la partie en cours
let SLOT = 1;          // emplacement de sauvegarde actif (1 à 3, 4 = défi)
let Q = [];            // file des fenêtres (événements, menus)
let NOTES = [];        // messages courts à afficher
let VIEW = 'start';    // écran affiché : start ou game

// le hasard : celui du téléphone, sauf pendant un défi où tout le monde a le même
function RN() { if (!S || !S.defi || S.rs == null) return Math.random(); let a = S.rs = (S.rs + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rnd = (a, b) => a + RN() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const chance = p => RN() < p;
const pick = a => a[Math.floor(RN() * a.length)];
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
const uid = () => RN().toString(36).slice(2, 9);
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RN() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function gauss() { let u = 0, v = 0; while (!u) u = RN(); while (!v) v = RN(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }
function hsh(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; }
// hasard rejouable : la même graine donne toujours le même son, le même visage, la même pochette
function rng(seed) { let a = hsh(seed) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const NF0 = new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 0});
const NF1 = new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 1});
const NF2 = new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 2});
function fmt(n) {
  n = +n || 0; const a = Math.abs(n), s = n <= -0.5 ? '−' : '';
  if (a >= 1e9) return s + NF2.format(a / 1e9) + ' Md€';
  if (a >= 1e6) return s + NF2.format(a / 1e6) + ' M€';
  return s + NF0.format(Math.round(a)) + ' €';
}
const sfmt = n => (n >= 0.5 ? '+' : '') + fmt(n);
const nb = n => NF0.format(Math.round(n || 0));
// grands nombres : 12 400, 340 k, 2,4 M
function big(n) { n = +n || 0; const a = Math.abs(n); if (a >= 1e9) return NF2.format(n / 1e9) + ' Md'; if (a >= 1e6) return NF1.format(n / 1e6) + ' M'; if (a >= 1e5) return NF0.format(n / 1e3) + ' k'; return NF0.format(Math.round(n)); }
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
// « de Lyon », « d’Olympe », « du Comptable », « des Zéro », « aux Zéro »
const de = s => /^Les /.test(s) ? 'des ' + s.slice(4) : /^Le /.test(s) ? 'du ' + s.slice(3) : /^[aeiouhéèêâîïôûAEIOUHÉÈÊÂÎÏÔÛ]/.test(s) ? 'd’' + s : 'de ' + s;
const aL = s => /^Les /.test(s) ? 'aux ' + s.slice(4) : /^Le /.test(s) ? 'au ' + s.slice(3) : 'à ' + s;
const aLb = s => aL(esc(s)).replace(/^(aux|au|à) (.*)$/, '$1 <b>$2</b>'), deB = s => de(esc(s)).replace(/^(des |du |de |d’)(.*)$/, '$1<b>$2</b>');
const plur = (n, a, b) => (n >= 1000 ? nb(n) : n) + ' ' + (n > 1 ? b || a + 's' : a);
// accords : {il|elle} selon la personne, {il|elle|ils} pour un duo
const DUO1 = {Il: 'L’un des deux', il: 'l’un des deux', lui: 'eux', Lui: 'Eux', le: 'les', son: 'leur', sa: 'leur', ses: 'leurs', Son: 'Leur', Sa: 'Leur', Ses: 'Leurs'};
const gx = (p, s) => String(s).replace(/\{([^{}|]*)\|([^{}|]*)(?:\|([^{}|]*))?\}/g, (m, a, b, c) => p && p.duo ? (c != null ? c : DUO1[a] || a) : p && p.g === 'f' ? b : a);
const me = s => gx({g: S ? S.g : 'h'}, s);
// ---------- Le calendrier : un tour = une semaine, un samedi à la fois ----------
const dOf = t => new Date(Date.UTC(START_YEAR, window.MEGA ? MEGA.m0 : 0, 2 + 7 * t)), dayN = d => d.getUTCDate() === 1 ? '1er' : String(d.getUTCDate());
const dateOf = t => { const d = dOf(t); return dayN(d) + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }, dateStr = () => dateOf(S.t), satS = t => { const d = dOf(t == null ? S.t : t); return 'Samedi ' + dayN(d) + ' ' + MOIS[d.getUTCMonth()]; };
function setDate() { const d = dOf(S.t); S.m = d.getUTCMonth(); S.y = d.getUTCFullYear(); }
// un soir qui compte tombe-t-il cette semaine-là ? (du lundi au dimanche)
function feteOf(t) { const s = dOf(t).getTime(), D = 864e5; for (const f of FET) for (const y of [START_YEAR, dOf(t).getUTCFullYear(), dOf(t).getUTCFullYear() + 1]) { const x = Date.UTC(y, f.m, f.d); if (x >= s - 5 * D && x <= s + D) return f; } return null; }
const agoW = t => { const w = S.t - t; return w <= 0 ? 'cette semaine' : w === 1 ? 'la semaine dernière' : w < 9 ? 'il y a ' + w + ' semaines' : w < 52 ? 'il y a ' + Math.round(w / 4.35) + ' mois' : 'il y a ' + plur(Math.floor(w / 52), 'an'); };
function note(t) { if (t) NOTES.push(t); }
function logm(t) { S.log.unshift({d: dateStr(), t}); if (S.log.length > 160) S.log.pop(); }
function ach(k) { if (!S || S.ach[k]) return; const a = ACH.find(x => x[0] === k); if (!a) return; S.ach[k] = S.t + 1; note('Succès : ' + a[1]); logm('Succès : ' + a[1]); }
function pushModal(m) { if (m) Q.push(m); }
const stat = (k, n) => { S.stat[k] = (S.stat[k] || 0) + (n == null ? 1 : n); return S.stat[k]; };
const since = k => S.t - (S.seen[k] == null ? -99 : S.seen[k]);

// ---------- L'argent ----------
const poor = a => S.cash >= a ? false : 'Il te manque ' + fmt(a - S.cash);
function pay(a, k) { a = Math.round(a); S.cash -= a; k = k || 'perso'; S.mon[k] = (S.mon[k] || 0) - a; }
function earn(a, k) { a = Math.round(a); S.cash += a; if (k) S.mon[k] = (S.mon[k] || 0) + a; return a; }
function spend(a, k) { a = Math.round(a); S.cash -= a; if (k) S.mon[k] = (S.mon[k] || 0) - a; return a; }
const WK = 12 / 52;   // un mois ramené à la semaine
// un prix qui suit la taille de ce que tu as construit
const inf2 = a => Math.round(a * (1 + S.hype / 110 + [0, 0.15, 0.7, 2.2, 6.5, 15, 44][topClub() + 1] + Math.log10(Math.max(1, S.fans / 3000)) * 0.5) / 10) * 10;
const rd2 = v => { const r = v > 200000 ? 10000 : v > 20000 ? 1000 : v > 2000 ? 100 : v > 200 ? 10 : 5; return Math.round(v / r) * r; };

// ---------- Effets : applique et renvoie un petit résumé lisible ----------
const FXN = {hype: 'hype', resp: 'réputation', happy: 'moral', stress: 'stress', health: 'santé', oreille: 'oreille', flair: 'flair', tchatche: 'tchatche', gestion: 'gestion'}, SKP = ['oreille', 'flair', 'tchatche', 'gestion'];
// plus une jauge est haute, plus elle est dure à monter ; un stress déjà bas ne descend plus beaucoup
const softG = (k, b, v) => k === 'hype' && v > 0 ? v * Math.max(0.16, 1 - b / 116) : k === 'resp' && v > 0 ? v * Math.max(0.1, 0.92 - b / 112) : k === 'happy' && v > 0 ? v * Math.max(0.16, 1 - Math.max(0, b - 38) / 72) : k === 'stress' && v < 0 ? v * clamp(b / 52, 0.3, 1) : SKP.includes(k) && v > 0 ? v * Math.max(0.22, 1 - b / 122) : v;
function fx(o) {
  const c = []; if (!o) return '';
  if (o.cash) { S.cash += Math.round(o.cash); S.mon.div = (S.mon.div || 0) + Math.round(o.cash); c.push(sfmt(o.cash)); }
  for (const k in FXN) if (o[k]) { const T = SKP.includes(k) ? S.sk : S, b = T[k]; T[k] = clamp(T[k] + softG(k, b, o[k])); const d = Math.round(T[k] - b); if (d) c.push(FXN[k] + ' ' + (d > 0 ? '+' : '−') + Math.abs(d)); }
  if (o.prop && S.clubs.length) { for (const s of S.clubs) s.prop = clamp(s.prop + o.prop); c.push('état ' + (o.prop > 0 ? '+' : '−') + Math.abs(Math.round(o.prop))); }
  if (o.voi && S.clubs.length) { const s = mainClub(), b = s.voi; s.voi = clamp(s.voi + o.voi); const d = Math.round(s.voi - b); if (d) c.push('voisins ' + (d > 0 ? 'plus fâchés' : 'plus calmes')); }
  if (o.louche) { const b = S.louche; S.louche = clamp(S.louche + o.louche * (o.louche > 0 ? (1 - roleK('admin') * 0.25) * df().lo : 1)); if (o.louche > 0) S.flags.sale = S.t; const d = Math.round(S.louche - b); if (d) c.push('soupçons ' + (d > 0 ? '+' : '−') + Math.abs(d)); }
  if (o.fans) { const d = fansUp(o.fans); if (Math.abs(d) >= 1) c.push((d > 0 ? '+' : '−') + big(Math.abs(d)) + ' abonnés'); }
  return c.length ? ' (' + c.map(x => x.replace(/ /g, '\u00a0')).join(', ') + ')' : '';
}
// tes abonnés : au début ça double vite, ensuite ça se mérite
function fansUp(n) { const b = S.fans; S.fans = Math.round(clamp(S.fans + (n > 0 ? n * clamp(1 - Math.log10(Math.max(100, S.fans)) / 8.4, 0.12, 1) : n), 20, 9e7)); if (S.fans >= 1e4) ach('k10'); if (S.fans >= 1e5) ach('k100'); if (S.fans >= 1e6) ach('m1'); return S.fans - b; }
const ok = (t, o) => me(t) + fx(o);
const chipT = x => String(x || '').replace(/^\s*\(|\)\s*$/g, '').replace(/\)\s*\(/g, ' · ');
// ce qui arrive à quelqu'un, et ce qu'il en retient
function touch(p, o, mem, v) {
  if (!p) return ''; const c = [];
  for (const k of ['rel', 'mood', 'fat', 'ven', 'sty', 'org']) if (o && o[k]) { let d = o[k]; if (k === 'rel' && d < 0 && p.tr === 'jaloux') d *= 1.4; if ((k === 'ven' || k === 'sty' || k === 'org') && d > 0) d *= Math.max(0.2, 1 - (p[k] || 0) / 115); const b = p[k] || 0; p[k] = clamp(b + d); const r = Math.round(p[k] - b); if (r) c.push({rel: 'lien', mood: 'humeur', fat: 'fatigue', ven: 'service', sty: 'oreille', org: 'sang-froid'}[k] + ' ' + (r > 0 ? '+' : '−') + Math.abs(r)); }
  if (mem) recall(p, mem, v || 0);
  return c.length ? ' (' + esc(nm(p)).replace(/ /g, '\u00a0') + ' : ' + c.map(x => x.replace(/ /g, '\u00a0')).join(', ') + ')' : '';
}
// un souvenir qui revient ne s'empile pas : il se rafraîchit, un peu plus fort
function recall(p, x, v) { if (!p.mem) p.mem = []; if (p.tr === 'jaloux' && v < 0) v *= 1.4; const o = p.mem.findIndex(m => m.x === x); if (o >= 0) { const m = p.mem.splice(o, 1)[0]; m.v = Math.round(clamp(m.v * Math.max(0.25, 1 - (S.t - m.t) / 160) * 0.6 + v, -45, 45)); m.t = S.t; m.n = (m.n || 1) + 1; p.mem.unshift(m); return; } p.mem.unshift({t: S.t, x, v: Math.round(v)}); if (p.mem.length > 9) { let i = p.mem.length - 1, w = i; for (; i > 0; i--) if (Math.abs(p.mem[i].v) < Math.abs(p.mem[w].v)) w = i; p.mem.splice(w, 1); } }
const memSum = p => sum(p.mem || [], m => m.v * Math.max(0.25, 1 - (S.t - m.t) / 160));
// une dette : tout est compté à la semaine
const mkDebt = (a, r, m, who) => { const w = Math.round(m * 4.35), q = r / 52; S.debt = {a, r, pay: Math.round(a * q / (1 - Math.pow(1 + q, -w))), who}; };

// ---------- Nouvelle partie ----------
function baseState(o) {
  S = {v: VERSION, gid: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), name: o.name || 'Lucas', sur: o.sur || 'Royer', g: o.g || 'h', look: o.look || 0, start: o.start, city: o.city || 'romans', nm: o.nm || 'Minuit Dix',
    y: START_YEAR, m: 0, t: 0, age: 21, cash: 400, debt: null, fans: 120, hype: 4, resp: 8, happy: 64, stress: 16, health: 86, louche: 0, sk: {oreille: 16, flair: 16, tchatche: 18, gestion: 14}, wk: 3, used: {},
    job: null, clubs: [], mode: null, plan: {th: 'libre', dj: null, px: null, bar: 1, sec: 0, dress: 0}, gigs: [], gig: null, lieu: null, lieux: [], of: [], dj: {}, thm: {}, trk: [], rec: [], mag: {noir: 0, qual: 0}, crew: [], pros: [], out: [], riv: null, plot: null, rch: [],
    links: {}, deal: {}, spons: [], sms: [], feed: [], log: [], ach: {}, flags: {}, seen: {}, stat: {}, mon: {}, last: null, hist: {cash: [], fans: [], note: []}, goal: {}, news: null, trd: null,
    fam: {mum: {rel: 70}, bro: {n: '', g: 'h', age: 15, rel: 62}}, love: null, kids: [], house: 0, car: 0, over: false, savedAt: 0, tab: 'home', diff: o.diff == null ? 1 : +o.diff};
  if (o.defi) { S.defi = o.defi; S.rs = hsh(o.defi.id + ':0') | 0; }
  S.fam.bro.g = chance(0.5) ? 'h' : 'f'; S.fam.bro.n = nmFree(S.fam.bro.g); return S;
}
function newGame(o) {
  baseState(o);
  if (o.start === 'v') { S.age = 22; S.cash = 520; S.sk.flair = 28; S.job = {b: o.ens || 'sphinx', g: 0, perf: 44, t0: 0}; S.pros = [mkProspect({lvl: 0, star: 1})]; logm('Une oreillette qui grésille, un blouson trop grand. Bienvenue ' + aB(S.job.b) + ', ' + aV(S.city) + '.'); }
  else if (o.start === 'd') { S.age = 20; S.cash = 380; S.sk.oreille = 34; S.fans = 260; S.trk.push(Object.assign(mkTrk(o.gn || 'house', 38), {n: 'Premier jet', t: 0, st: 0, mine: 1})); S.pros = [mkProspect({lvl: 0, star: 1})]; logm('Deux platines d’occasion, une enceinte, un mur en papier. Le voisin connaît déjà toute ta discographie.'); }
  else if (o.start === 'h') {
    S.age = 28; S.cash = 3600; S.resp = 18; S.sk.gestion = 22; S.clubs.push(mkClub(1, S.city, {snd: 1, lgt: 1, prop: 26, voi: 8, t0: -1, nm: S.nm})); mkDebt(16500, 0.044, 60, 'la banque de ton oncle'); S.crew.push(crewize(mkStar('bernie'), {rel: 62, role: 'bar', pay: 690})); S.flags.s_bernie = 1; S.thm.a80 = {t: -9, n: 0};
    logm('Ton oncle t’a laissé les clés, une boule à facettes, et une facture d’électricité de 2019.');
  } else { S.age = 23; S.cash = 860; S.sk.tchatche = 32; S.fans = 340; S.hype = 8; S.pros = [mkProspect({lvl: 0, star: 1})]; logm('Pas de salle, pas de matos, pas d’argent. Mais tout le monde a ton numéro.'); }
  S.wk = weekDays(); setDate(); S.cashStart = S.cash; weekOffers(true); S.mode = modes()[0] || 'rien'; S.news = {d: dateStr(), t: pick(NEWS0)}; S.hist.cash.push(Math.round(S.cash)); S.hist.fans.push(S.fans); firstSms(); feedStart(); return S;
}
const weekDays = () => S.job ? 2 : 3;

// ---------- Trois niveaux, à changer quand on veut ----------
// cl monde, ct loyers, rv force du rival, lo soupçons, ga galères, tm temps pour décider, rx prix des clubs mythiques, gl ce que la copie te prend quand tu es grand
const DIF = [
  {n: 'Tranquille', d: 'Des voisins sourds, des clients polis, un rival qui se couche tôt', cl: 1.22, ct: 0.8, rv: 0.6, lo: 0.7, ga: 0.72, tm: 1.45, rx: 0.8, gl: 0, am: 3},
  {n: 'Normal', d: 'La vraie nuit, avec un peu plus de lumière', cl: 1, ct: 1, rv: 1, lo: 1, ga: 1, tm: 1, rx: 1, gl: 0.14, am: 0},
  {n: 'Sans pitié', d: 'Files nerveuses, loyers qui grimpent, contrôles à répétition, et plus tu es grand, plus on te copie', cl: 0.84, ct: 1.3, rv: 1.6, lo: 1.5, ga: 1.4, tm: 0.7, rx: 1.4, gl: 0.36, am: -5}
];
const df = () => DIF[S && S.diff != null ? S.diff : 1], rchP = r => Math.round(r.p * df().rx / 1e5) * 1e5;
const topK = () => df().cl * (1 - df().gl * clamp(Math.log10(Math.max(1, avg((S.hist.ca || []).slice(-8)) / 60000)) / 1.6, 0, 1));

// ---------- Compatibilité des sauvegardes ----------
function ensure(o) {
  if (!o || typeof o !== 'object' || !o.name || !Array.isArray(o.clubs) || !Array.isArray(o.trk) || !o.fam || !o.sk || o.sk.oreille == null) return null;
  const d = {links: {}, deal: {}, goal: {}, sms: [], feed: [], log: [], ach: {}, flags: {}, seen: {}, stat: {}, mon: {}, used: {}, hist: {cash: [], fans: [], note: []}, crew: [], pros: [], out: [], rch: [], kids: [], spons: [], gigs: [], lieux: [], of: [], dj: {}, thm: {}, rec: [], mag: {noir: 0, qual: 0}, plan: {th: 'libre', dj: null, px: null, bar: 1, sec: 0, dress: 0}};
  for (const k in d) { if (o[k] == null) o[k] = d[k]; else if (typeof d[k] === 'object' && !Array.isArray(d[k])) o[k] = Object.assign({}, d[k], o[k]); }
  if (o.wk == null) o.wk = 3; if (o.diff == null) o.diff = 1; if (o.louche == null) o.louche = 0; if (!o.nm) o.nm = 'Minuit Dix'; if (!o.gid) o.gid = 'p' + hsh(o.name + o.sur + o.start); return o;
}


// ---------- Sauvegardes (navigateur + compte) ----------
const SKEY = n => n === 4 ? 'empire-nocturne-defi' : 'empire-nocturne-slot-' + n, SLOTKEY = 'empire-nocturne-slot';
// En ligne : une copie par emplacement, jamais écrite tant qu'on n'a pas réussi à lire ce qui s'y trouve déjà.
const CLOUD = {db: null, id: null, state: 'off', timer: null, tslot: 0, saves: {}, ok: {}, busy: {}, next: {}, last: {}, wiped: {}, s0: 0};
try { SLOT = Math.min(NSLOT, Math.max(1, +localStorage.getItem(SLOTKEY) || 1)); } catch (e) {}
function statusOf(o) { const E = o.job && ENS[o.job.b], T = o.clubs.length ? Math.max(...o.clubs.map(s => s.k)) : -1; return o.defi ? 'Défi : ' + o.defi.n : o.clubs.length > 1 ? o.nm + ', ' + plur(o.clubs.length, 'club') : o.clubs.length ? o.clubs[0].nm + ', ' + SH[T].s.toLowerCase() : E ? GRD[o.job.g].split('|')[o.g === 'f' && GRD[o.job.g].includes('|') ? 1 : 0] + ', ' + E.n : o.start === 'd' ? 'DJ, ' + big(o.fans) + ' abonnés' : 'Sans toit, plein de contacts'; }
function summary(o) { if (!o) return null; return {name: o.name + ' ' + o.sur, age: o.age, date: dateOf(o.t), cash: o.cash, st: statusOf(o), savedAt: o.savedAt || 0, over: !!o.over}; }
function localRead(n) { try { const t = localStorage.getItem(SKEY(n)); return t ? ensure(JSON.parse(t)) : null; } catch (e) { return null; } }
function readSlot(n) { const a = localRead(n), b = CLOUD.saves[n] || null; if (a && b) return (b.savedAt || 0) > (a.savedAt || 0) ? b : a; return a || b; }
let SAVKO = 0;   // sauvegardes refusées d'affilée : on prévient, puis on le redit de temps en temps
function save() {
  if (!S) return; if (S.story) { hxSave(); return; } S.savedAt = Date.now(); const json = JSON.stringify(S);
  try { localStorage.setItem(SKEY(SLOT), json); if (SLOT < 4) localStorage.setItem(SLOTKEY, String(SLOT)); SAVKO = 0; } catch (e) { if (!CLOUD.ok[SLOT] && SAVKO++ % 8 === 0) toast('Mémoire du navigateur pleine ou bloquée : va dans « Moi » et copie un code de sauvegarde'); }
  CLOUD.saves[SLOT] = null;
  if (CLOUD.ok[SLOT]) { CLOUD.wiped[SLOT] = null; clearTimeout(CLOUD.timer); const slot = CLOUD.tslot = SLOT; CLOUD.timer = setTimeout(() => { CLOUD.tslot = 0; cloudWrite(slot, json); }, 1200); }
}
const cdoc = n => CLOUD.db.doc('data/users/' + CLOUD.id + '/slot' + n);
const cdel = n => { CLOUD.last[n] = null; try { cdoc(n).delete().catch(() => {}); } catch (e) {} };
// une seule écriture à la fois par emplacement ; la dernière version demandée passe ensuite
function cloudWrite(n, json, again) {
  if (!CLOUD.db || !CLOUD.ok[n] || CLOUD.last[n] === json) return;
  if (CLOUD.busy[n]) { CLOUD.next[n] = json; return; }
  CLOUD.busy[n] = 1;
  pack(json).then(b => cdoc(n).set(b)).then(() => { CLOUD.last[n] = json; CLOUD.state = 'on'; }, e => {
    CLOUD.state = 'err'; if (!again && !CLOUD.next[n] && !(e && /invalid|quota/.test(e.code))) setTimeout(() => { if (!CLOUD.busy[n] && !CLOUD.next[n] && !CLOUD.wiped[n]) cloudWrite(n, json, 1); }, 2500 + Math.random() * 2500);
  }).then(() => { CLOUD.busy[n] = 0; const x = CLOUD.next[n]; CLOUD.next[n] = null; if (x === 'DEL') cdel(n); else if (x) cloudWrite(n, x); });
}
function wipeSlot(n) {
  const o = readSlot(n); try { localStorage.removeItem(SKEY(n)); } catch (e) {}
  CLOUD.saves[n] = null; CLOUD.next[n] = null; if (o) CLOUD.wiped[n] = o.gid; if (CLOUD.tslot === n) clearTimeout(CLOUD.timer);
  if (CLOUD.ok[n]) { if (CLOUD.busy[n]) CLOUD.next[n] = 'DEL'; else cdel(n); }
}
// compressé quand le navigateur sait faire : une longue partie prend trois fois moins de place
async function pack(json) {
  const t = Date.now(); if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') return {json, t};
  try {
    const b = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let x = '';
    for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return {z: btoa(x), t};
  } catch (e) { return {json, t}; }
}
async function unpack(d) {
  if (d.json) return ensure(JSON.parse(d.json));
  const x = atob(d.z), b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i);
  return ensure(JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()));
}
const enc64 = o => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
// un code collé vient de quelqu'un d'autre : on n'y laisse passer aucune balise
const clean = o => typeof o === 'string' ? o.replace(/[<>"`]/g, '') : Array.isArray(o) ? o.map(clean) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [clean(k), clean(v)])) : o;
function dec64(c) { try { return clean(JSON.parse(decodeURIComponent(escape(atob(String(c).replace(/\s+/g, '')))))); } catch (e) { return null; } }
const exportCode = () => enc64(S), importCode = c => ensure(dec64(c));