'use strict';
// ===================== LES PLATINES : neuf musiques fabriquées par le jeu, deux platines, un filtre, un drop =====================
// Chaque morceau a une graine : la même graine redonne toujours la même basse, les mêmes accords, le même refrain.
const mnr = [0, 3, 7], mjr = [0, 4, 7], CHQ = (r, maj) => (maj ? [0, 5, -7, 7, -5] : [3, -4, -2, 8, 10]).includes(r) ? mjr : mnr;
const PRGm = [[0, 0, -4, -2], [0, 3, -4, -2], [0, -4, 3, -2], [0, 0, 5, 3], [0, -2, -4, -2]], PRGj = [[0, -5, -3, 5], [0, -3, 5, -5], [-3, 5, 0, -5], [0, 5, 0, -5]];
// un accord passé dans un filtre : c'est lui qui fait la couleur
function chordS(c, o, t, m, I, d, v, type, f0, f1, at) {
  const l = c.createBiquadFilter(), g = c.createGain(); l.type = 'lowpass'; l.Q.value = 1.4; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(Math.max(60, f1 || f0), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (at || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); l.connect(g); g.connect(o);
  I.forEach((i, k) => { const x = c.createOscillator(); x.type = type || 'sawtooth'; x.frequency.value = mtof(m + i); x.detune.value = (k % 3 - 1) * 7; x.connect(l); x.start(t); x.stop(t + d + 0.03); });
}
const bassS = (c, o, t, m, d, v, type, f, q) => { const x = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(); x.type = type || 'sawtooth'; x.frequency.value = mtof(m); l.type = 'lowpass'; l.Q.value = q || 2; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(Math.max(50, f * 0.3), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); x.connect(l); l.connect(g); g.connect(o); x.start(t); x.stop(t + d + 0.03); };
const plk = (c, o, t, m, d, v, type) => { tone(c, o, t, mtof(m), d, v, type || 'triangle', 0.003); tone(c, o, t, mtof(m + 12), d * 0.5, v * 0.3, 'sine', 0.002); };
// la grosse caisse creuse la musique autour d'elle : c'est ça, le « pompage »
const duck = (K, t, k) => { const g = K.duk.gain; g.cancelScheduledValues(t); g.setValueAtTime(k == null ? 0.28 : k, t); g.linearRampToValueAtTime(1, t + 0.21); };
const PENm = [0, 3, 5, 7, 10, 12, 15], PENj = [0, 2, 4, 7, 9, 12, 14];
function riff(r, n, pen, den) { const L = []; let k = Math.floor(r() * 4); for (let i = 0; i < n; i++) { if (r() < den) { k = clamp(k + Math.floor(r() * 5) - 2, 0, pen.length - 1); L.push(pen[k]); } else L.push(null); } return L; }

// f(c, D = batterie, M = musique, t, n = double croche depuis le début du morceau, K = ce que la graine a décidé)
const GEN = {
  retro: {mk: r => ({p: PRGm[Math.floor(r() * 5)], ld: riff(r, 16, PENm, 0.5), oc: r() < 0.5}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[Math.floor(B / 2) % 4], I = CHQ(R - K.k);
    if (b % 4 === 0) { DR.kick(c, D, t, 0.9); duck(K, t, 0.4); } if (b === 4 || b === 12) { DR.clap(c, D, t, 0.6); DR.snare(c, D, t, 0.4); } if (b % 4 === 2) DR.ohat(c, D, t, 0.62); if (b % 2 === 0) DR.hat(c, D, t, 0.3);
    if (b % 2 === 0) bassS(c, M, t, R + (b % 4 === 2 ? 12 : 0), 0.15, 0.34, 'sawtooth', 900); if (b === 0 && B % 2 === 0) for (const i of I) tone(c, M, t, mtof(R + 24 + i), 1.8, 0.05, 'sawtooth', 0.25); if (b === 6 || b === 14) chordS(c, M, t, R + 24, I, 0.2, 0.07, 'square', 3200, 900);
    const l = K.ld[(n >> 1) % 16]; if (b % 2 === 0 && l != null && B % 4 > 1) tone(c, M, t, mtof(K.k + 36 + l), 0.2, 0.075, 'square', 0.004); if (K.e > 3 && b % 4 === 3) DR.rim(c, D, t, 0.4); }},
  house: {mk: r => ({p: PRGm[Math.floor(r() * 5)], st: [[0, 3, 6, 10, 13], [2, 5, 8, 11, 14], [0, 3, 8, 11], [3, 6, 11, 14]][Math.floor(r() * 4)], bs: [[2, 6, 7, 10, 14], [2, 3, 6, 10, 13], [0, 6, 10, 11, 14]][Math.floor(r() * 3)], org: r() < 0.5, ld: riff(r, 16, PENm, 0.35)}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[B % 4], I = CHQ(R - K.k).concat(10);
    if (b % 4 === 0) { DR.kick(c, D, t, 1); duck(K, t); } if (b === 4 || b === 12) DR.clap(c, D, t, 0.62); if (b % 4 === 2) DR.ohat(c, D, t, 0.6); if (b % 2) DR.shk(c, D, t + 0.012, 0.42);
    if (K.bs.includes(b)) bassS(c, M, t, R + (b > 11 ? 7 : 0), 0.17, 0.42, K.org ? 'square' : 'triangle', 620); if (K.st.includes(b)) chordS(c, M, t, R + 24, I, K.org ? 0.16 : 0.3, 0.075, K.org ? 'square' : 'sawtooth', K.org ? 2200 : 2900, 500);
    const l = K.ld[(n >> 1) % 16]; if (b % 2 === 0 && l != null && B % 8 > 3) plk(c, M, t, K.k + 36 + l, 0.34, 0.085); if (K.e > 3 && [3, 7, 10].includes(b)) DR.conga(c, D, t, 0.45); }},
  techno: {mk: r => ({ac: riff(r, 16, [0, 0, 12, 3, 7, 10, 15], 0.72), sb: [[4, 10], [6, 13], [3, 9, 14], [8]][Math.floor(r() * 4)], acid: r() < 0.6}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k - 5; if (b % 4 === 0) { DR.kick(c, D, t, 1.12, 190); duck(K, t, 0.2); } else tone(c, M, t, mtof(R - 12), 0.11, 0.3, 'sine', 0.012);
    DR.hat(c, D, t, b % 4 === 2 ? 0.55 : 0.2 + (b % 3) * 0.05); if (b % 4 === 2) DR.ohat(c, D, t, 0.4); if (b === 12 || (B % 4 === 3 && b === 14)) DR.clap(c, D, t, 0.4); if (K.sb.includes(b) && B % 2) chordS(c, M, t, R + 24, [0, 3, 7, 10], 0.34, 0.075, 'sawtooth', 1500, 240);
    const a = K.ac[b]; if (K.acid && a != null) bassS(c, M, t, R + 12 + a, 0.12, 0.16, 'sawtooth', 500 + 1900 * (0.5 + 0.5 * Math.sin(n / 41)), 11); if (K.e > 3 && b % 8 === 3) DR.tom(c, D, t, 0.45); }},
  afro: {mk: r => ({p: PRGm[Math.floor(r() * 5)], ma: riff(r, 16, PENm, 0.62), cg: r() < 0.5}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[Math.floor(B / 2) % 4]; if (b % 4 === 0) { DR.kick(c, D, t, 0.86); duck(K, t, 0.42); } DR.shk(c, D, t, b % 4 === 2 ? 0.62 : 0.32);
    if ([3, 6, 11, 14].includes(b)) DR.conga(c, D, t, 0.72); if ([7, 10, 15].includes(b)) DR.congb(c, D, t, 0.72); if ((K.cg ? [4, 12] : [4, 7, 12]).includes(b)) DR.snap(c, D, t, 0.8); if ([0, 6, 10].includes(b)) bassS(c, M, t, R + (b === 10 ? 7 : 0), 0.32, 0.46, 'sine', 700, 1);
    const l = K.ma[b]; if (l != null) { tone(c, M, t, mtof(K.k + 24 + l), 0.19, 0.14, 'sine', 0.002); tone(c, M, t, mtof(K.k + 24 + l) * 4, 0.06, 0.05, 'sine', 0.001); } if (b === 0 && B % 2 === 0) for (const i of CHQ(R - K.k)) tone(c, M, t, mtof(R + 24 + i), 2.4, 0.03, 'sawtooth', 0.4); if (K.e > 3 && [2, 5, 13].includes(b)) DR.tom(c, D, t, 0.4); }},
  latino: {mk: r => ({p: PRGm[Math.floor(r() * 5)], ld: riff(r, 16, PENm, 0.55)}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[B % 4], I = CHQ(R - K.k); if (b % 4 === 0) { DR.kick(c, D, t, 0.95); duck(K, t, 0.5); } if ([3, 6, 11, 14].includes(b)) DR.snare(c, D, t, 0.62); if (b % 2 === 0) DR.hat(c, D, t, 0.34);
    if ([0, 3, 6, 8, 11, 14].includes(b)) bassS(c, M, t, R, 0.15, 0.46, 'triangle', 640); if ([2, 6, 10, 14].includes(b)) chordS(c, M, t, R + 24, I, 0.13, 0.085, 'square', 2600, 800); const l = K.ld[b]; if (l != null && B % 4 > 0) plk(c, M, t, K.k + 36 + l, 0.22, 0.085); if (K.e > 3 && b % 4 === 1) DR.conga(c, D, t, 0.42); }},
  rap: {mk: r => ({p: PRGm[Math.floor(r() * 5)], kk: [[0, 7, 10], [0, 3, 10], [0, 6, 7, 13]][Math.floor(r() * 3)], ml: riff(r, 16, PENm, 0.45), tr: r() < 0.6}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[B % 4] - 12, d = 60 / MX.bpm / 4; if (K.kk.includes(b)) { DR.kick(c, D, t, 0.95, 140); tone(c, M, t, mtof(R + 12), 0.42, 0.5, 'sine', 0.004, mtof(R + 12) * 0.97); } if (b === 4 || b === 12) { DR.snare(c, D, t, 0.75); DR.clap(c, D, t, 0.4); }
    if (b % 2 === 0) DR.hat(c, D, t, 0.42); if (K.tr && B % 2 && (b === 10 || b === 14)) for (let i = 0; i < 3; i++) DR.hat(c, D, t + i * d / 1.5, 0.3); const l = K.ml[b]; if (l != null) { tone(c, M, t, mtof(K.k + 24 + l), 0.7, 0.1, 'triangle', 0.004); tone(c, M, t, mtof(K.k + 36 + l), 0.35, 0.035, 'sine', 0.004); } if (b === 0) for (const i of [0, 3, 7]) tone(c, M, t, mtof(R + 36 + i), 1.8, 0.024, 'sawtooth', 0.3); if (K.e > 3 && b === 15) DR.ohat(c, D, t, 0.4); }},
  tube: {mk: r => ({p: PRGj[Math.floor(r() * 4)], ld: riff(r, 16, PENj, 0.6)}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[B % 4], I = (R - K.k === -3 ? mnr : mjr); if (b % 4 === 0) { DR.kick(c, D, t, 1); duck(K, t, 0.2); } if (b === 4 || b === 12) DR.clap(c, D, t, 0.7); if (b % 4 === 2) DR.ohat(c, D, t, 0.55);
    if (b % 4 === 2) bassS(c, M, t, R, 0.17, 0.44, 'sawtooth', 760); if ([0, 3, 6, 8, 11, 14].includes(b)) chordS(c, M, t, R + 24, I.concat(12), 0.24, 0.07, 'sawtooth', 4200, 1500); const l = K.ld[(n >> 1) % 16]; if (b % 2 === 0 && l != null && B % 8 > 1) tone(c, M, t, mtof(K.k + 36 + l), 0.17, 0.085, 'square', 0.003); if (K.e > 3 && b % 2) DR.shk(c, D, t, 0.4); }},
  guinche: {mk: r => ({p: PRGj[Math.floor(r() * 4)], ld: riff(r, 32, PENj, 0.7)}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[B % 4], I = (R - K.k === -3 ? mnr : mjr); if (b % 8 === 0) { DR.kick(c, D, t, 0.75); duck(K, t, 0.7); } if (b % 8 === 4) DR.snare(c, D, t, 0.45); if (b % 4 === 2) DR.hat(c, D, t, 0.42); if (b % 8 === 0) bassS(c, M, t, R + (b === 8 ? 7 : 0), 0.26, 0.44, 'triangle', 700);
    if (b % 8 === 4) chordS(c, M, t, R + 24, I, 0.16, 0.085, 'square', 2400, 1400); const l = K.ld[(n >> 1) % 32]; if (b % 2 === 0 && l != null) for (const q of [-8, 8]) { const x = tone(c, M, t, mtof(K.k + 36 + l), 0.24, 0.05, 'sawtooth', 0.018); if (x) x.detune.value = q; } if (K.e > 3 && b % 8 === 6) DR.clap(c, D, t, 0.4); }},
  hard: {mk: r => ({p: [0, 0, -4, -2], ld: riff(r, 16, PENm, 0.66)}), f: (c, D, M, t, n, K) => {
    const b = n % 16, B = Math.floor(n / 16), R = K.k + K.p[Math.floor(B / 2) % 4]; if (b % 4 === 0) { DR.kick(c, D, t, 1.15, 240); tone(c, D, t, 62, 0.2, 0.42, 'square', 0.002, 41); duck(K, t, 0.12); } if (b % 4 === 2) { bassS(c, M, t, R, 0.12, 0.5, 'sawtooth', 1200, 4); DR.ohat(c, D, t, 0.5); } if (b === 4 || b === 12) DR.clap(c, D, t, 0.55);
    const l = K.ld[b]; if (l != null && B % 4 > 0) for (const q of [-14, 0, 13]) { const x = tone(c, M, t, mtof(K.k + 36 + l), 0.12, 0.045, 'sawtooth', 0.003); if (x) x.detune.value = q; } }}
};

// ---------- Fabriquer un morceau : genre, énergie, vitesse, titre ----------
function mkTrk(g, q, o) { const G = GN[g], e = clamp(Math.round(1 + RN() * 4), 1, 5); return Object.assign({id: uid(), g, e, bpm: Math.round(G.b[0] + RN() * (G.b[1] - G.b[0])), n: pick(TRKN) + pick(TRKX), q: Math.round(q == null ? 50 : q), seed: uid()}, o || {}); }
const trkK = tr => { const r = rng('tr' + tr.seed), G = GEN[tr.g], K = Object.assign({k: 40 + Math.floor(r() * 8), e: tr.e}, G.mk(r)); return K; };

// ---------- La table de mixage ----------
const MX = {on: 0, bpm: 122, tb: 122, step: 0, at: 0, tm: null, dk: [], mk: [], o: null, flt: null, hp: null, bld: 0, room: 'dj', prev: null};
const mxC = () => AU.mus && AU.c && AU.c.state === 'running' ? AU.c : null;
const mxT = () => MX.c ? MX.c.currentTime : performance.now() / 1000;
function mxStart(tr, room) {
  mxStop(); auGo(true); MX.c = AU.mus && AU.c ? AU.c : null; MX.on = 1; MX.wait = 0; MX.bpm = MX.tb = tr.bpm; MX.step = 0; MX.dk = []; MX.mk = []; MX.bld = 0; const c = MX.c;
  if (c) { MX.o = c.createGain(); MX.o.gain.value = 0.62; MX.flt = c.createBiquadFilter(); MX.flt.type = 'lowpass'; MX.flt.Q.value = 0.9; MX.flt.frequency.value = 18000; MX.hp = c.createBiquadFilter(); MX.hp.type = 'highpass'; MX.hp.Q.value = 1.2; MX.hp.frequency.value = 18; MX.hp.connect(MX.flt); MX.flt.connect(MX.o); MX.o.connect(AU.m); }
  MX.at = mxT() + 0.09; MX.room = 'x'; mxRoom(room || 'dj', 1); mxDeck(tr, 0, 1); MX.tm = setInterval(mxTick, 45); mxTick();
}
// chaque style a son poids : on les ramène tous au même volume
const GV = {retro: 1.42, house: 0.86, techno: 1.14, afro: 0.95, latino: 1.2, rap: 1.6, tube: 1.16, guinche: 1.55, hard: 0.98, last: 1.08};
function mxDeck(tr, s0, full, off) {
  if (tr.mys && !tr.buf) { const q = MYS.L.find(x => x.id === tr.id); if (q && q.buf) tr = Object.assign({}, tr, {buf: q.buf}); }
  const c = MX.c, k = trkK(tr), d = {tr, s0: s0 + (off || 0), K: k, off: off || 0}; if (c) { d.g = c.createGain(); d.g.gain.setValueAtTime(full ? 1 : 0.0001, c.currentTime); d.m = c.createGain(); k.duk = d.m; d.m.connect(d.g); d.v = c.createGain(); d.v.gain.value = tr.buf ? 0.95 : GV[tr.g] || 1; d.g.connect(d.v); d.v.connect(MX.hp); d.d = d.g; if (tr.buf) { MX.dk.push(d); try { mxSrc(d); } catch (e) {} return d; } } else k.duk = null; MX.dk.push(d); return d;
}
// un vrai fichier : il part sur le temps, boucle sur seize temps, et suit le tempo comme un vinyle
function mxSrc(d) {
  const c = MX.c, tr = d.tr; if (!c || !tr.buf) return; if (d.src) { try { d.src.stop(); } catch (e) {} } const s = c.createBufferSource(), per = 60 / tr.bpm, ph = tr.ph || 0, L = tr.buf.duration - ph - 0.02, u = [16, 8, 4, 1].find(k => L >= k * per) || 0, len = u ? Math.floor(L / (u * per)) * u * per : L, o0 = u ? Math.floor(len / (u * per) * 0.25) * u * per : 0, late = Math.max(0, MX.step - d.s0) * per / 4;
  s.buffer = tr.buf; s.loop = true; s.loopStart = ph; s.loopEnd = ph + len; s.playbackRate.value = clamp(MX.bpm / tr.bpm, 0.5, 2); s.connect(d.g); s.start(Math.max(c.currentTime + 0.005, MX.at + Math.max(0, d.s0 - MX.step) * 15 / MX.bpm), ph + (o0 + late) % len); d.src = s;
}
function mxTick() {
  if (!MX.on || document.visibilityState === 'hidden') return; const c = MX.c, T = mxT(); if (c && c.state !== 'running') { MX.wait = (MX.wait || 0) + 1; if (MX.wait > 30) { MX.c = null; MX.mk = []; MX.at = mxT() + 0.05; MX.dk = MX.dk.slice(-1); } else MX.at = T + 0.1; return; } if (MX.at < T - 0.35) MX.at = T + 0.05;
  while (MX.at < T + 0.2) {
    const d60 = 60 / MX.bpm / 4, t = MX.at; if (c) for (const d of MX.dk) { if (d.src) d.src.playbackRate.setValueAtTime(clamp(MX.bpm / d.tr.bpm, 0.5, 2), Math.max(t, c.currentTime)); if (d.tr.buf || (d.end && t > d.end)) continue; const n = MX.step - d.s0; if (n >= 0) { try { GEN[d.tr.g].f(c, d.d, d.m, t, n, d.K); } catch (e) {} } }
    if (c && MX.bld) { const q = MX.step - MX.bld, dn = q > 24 ? 1 : 2; if (q % dn === 0) { hiss(c, MX.o, t, 0.07, 0.1 + Math.min(0.24, q * 0.008), 'bandpass', 1500 + q * 60, 0.8); } }
    MX.mk.push([t, MX.step, MX.bpm]); if (MX.mk.length > 24) MX.mk.shift(); MX.step++; MX.at += d60; if (Math.abs(MX.tb - MX.bpm) > 0.01) MX.bpm += clamp(MX.tb - MX.bpm, -Math.max(0.5, Math.abs(MX.dg || 1)), Math.max(0.5, Math.abs(MX.dg || 1)));
  }
  if (c && MX.dk.length > 1) for (const d of MX.dk.slice()) if (d.end && c.currentTime > d.end + 0.4) { mxKill(d); MX.dk = MX.dk.filter(x => x !== d); } if (!c && MX.dk.length > 1) MX.dk = MX.dk.slice(-1);
}
const mxKill = d => { try { if (d.src) d.src.stop(); if (d.g) d.g.disconnect(); if (d.v) d.v.disconnect(); } catch (e) {} };
// où en est-on, en temps (noires), à cet instant
function mxBeat() { if (!MX.on || !MX.mk.length) return 0; const T = mxT() - (MX.c ? (MX.c.outputLatency || MX.c.baseLatency || 0) : 0); let m = MX.mk[0]; for (const q of MX.mk) { if (q[0] <= T) m = q; else break; } return m[1] / 4 + Math.max(-1, Math.min(0.5, (T - m[0]) / (60 / m[2]))); }
// le prochain morceau entre ; q : 3 parfait, 2 propre, 1 passable, 0 raté
function mxMix(tr, q) {
  if (!MX.on) return; const old = MX.dk[MX.dk.length - 1], c = MX.c, s0 = Math.ceil(MX.step / 4) * 4, d = mxDeck(tr, s0, 0, q === 0 ? 2 : 0); MX.tb = tr.bpm; MX.dg = (tr.bpm - MX.bpm) / 16;
  if (c) { const t = c.currentTime, L = q === 0 ? 0.25 : 1.9; d.g.gain.linearRampToValueAtTime(1, t + (q === 0 ? 0.1 : 0.7)); if (old && old.g) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0.0001, t + L); old.end = t + L; } if (q === 0) { sfx('scr'); setTimeout(() => { d.s0 -= 2; if (d.src && MX.dk.includes(d)) { try { mxSrc(d); } catch (e) {} } }, 1700); } }
  else if (old) MX.dk = [d];
}
// au loin, derrière la porte, dans le salon, dans la cabine
const ROOM = {porte: [230, 0.75], vip: [1500, 0.5], dj: [18000, 0.68], rue: [160, 0.5], menu: [900, 0.3]};
function mxRoom(k, now) { if (MX.room === k) return; MX.room = k; const c = MX.c, R = ROOM[k] || ROOM.dj; if (!c || !MX.flt) return; const t = c.currentTime; if (now) { MX.flt.frequency.value = R[0]; MX.o.gain.value = R[1]; return; } MX.flt.frequency.cancelScheduledValues(t); MX.flt.frequency.setTargetAtTime(R[0], t, 0.09); MX.o.gain.setTargetAtTime(R[1], t, 0.09); }
function mxBuild(on) { const c = MX.c; if (on) { MX.bld = MX.step; if (c) { MX.hp.frequency.cancelScheduledValues(c.currentTime); MX.hp.frequency.setValueAtTime(30, c.currentTime); MX.hp.frequency.exponentialRampToValueAtTime(900, c.currentTime + 3.6); } } else { MX.bld = 0; if (c) { MX.hp.frequency.cancelScheduledValues(c.currentTime); MX.hp.frequency.setTargetAtTime(18, c.currentTime, 0.008); } } }
function mxBoom() { const c = MX.c; if (!c) return; const t = c.currentTime; tone(c, AU.m, t, 120, 1.1, 0.8, 'sine', 0.002, 30); hiss(c, AU.m, t, 1.3, 0.26, 'highpass', 3800); hiss(c, AU.m, t, 0.3, 0.3, 'bandpass', 1200, 0.6); }
function mxStop() { clearInterval(MX.tm); MX.tm = null; MX.on = 0; MX.prev = null; const o = MX.o, D = MX.dk; MX.dk = []; if (o && AU.c) { try { o.gain.cancelScheduledValues(AU.c.currentTime); o.gain.setTargetAtTime(0, AU.c.currentTime, 0.1); setTimeout(() => { D.forEach(mxKill); try { o.disconnect(); } catch (e) {} }, 700); } catch (e) {} } MX.o = null; }
const loopStop = () => { mxStop(); };
// le téléphone se verrouille, une autre appli passe devant : tout se tait, puis tout reprend au même temps
function mxSleep(h) { const c = AU.c; if (!c) return; try { if (h) { if (c.state === 'running') { MX.slp = 1; const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } } else if (MX.slp || MX.on) { MX.slp = 0; MX.wait = 0; const p = c.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} }
// certains téléphones ne rendent le son qu'au prochain doigt posé
function mxWake() { const c = AU.c; if (!c) return; if (c.state !== 'running') { try { const p = c.resume(); if (p && p.then) p.then(mxBack, () => {}); } catch (e) {} } else if (MX.on && !MX.c) mxBack(); }
function mxBack() { if (!MX.on || MX.c || !AU.mus || !AU.c || AU.c.state !== 'running' || !MX.dk.length || (NT && NT.D && NT.D.hold)) return; const t = MX.dk[MX.dk.length - 1].tr, r = MX.room, p = MX.prev; mxStart(t, r === 'x' ? 'dj' : r); MX.prev = p; }
// écouter un morceau depuis les menus
function mxPreview(tr) { if (MX.prev === tr.id) { mxStop(); return 0; } if (!AU.mus) { toast('La musique est coupée : rallume-la dans « Moi »'); return 0; } mxStart(tr, 'dj'); MX.prev = tr.id; return 1; }

// ---------- Tes vrais sons : un fichier de ton téléphone, gardé dans ce navigateur ----------
const MYS = {L: [], ok: 0}, MYR = 32000, MYMAX = 12;
function mysDb() { return new Promise((res, rej) => { try { const q = indexedDB.open('empire-nocturne', 1); q.onupgradeneeded = () => { q.result.createObjectStore('sons', {keyPath: 'id'}); q.result.createObjectStore('pcm', {keyPath: 'id'}); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); }
const mysOf = x => ({id: x.id, n: x.n, g: x.g, bpm: x.bpm, ph: x.ph || 0, e: 4, q: 74, seed: x.id, mys: 1});
async function mysLoad() { if (MYS.ok) return; MYS.ok = 1; try { const d = await mysDb(), q = d.transaction('sons').objectStore('sons').getAll(); q.onsuccess = () => { MYS.L = (q.result || []).sort((a, b) => (a.t || 0) - (b.t || 0)).map(mysOf); if (S && VIEW === 'game' && S.tab === 'son') render(true); }; } catch (e) {} }
// où tombe le temps, et à quelle vitesse : on cherche la pulsation qui résonne le plus fort dans les attaques
function tempoOf(y, R, ref) {
  const H = Math.round(R / 200), fr = R / H, N = Math.floor(y.length / H), o = new Float32Array(N), a = 1 - Math.exp(-2 * Math.PI * 170 / R); let lp = 0, p1 = 0, p2 = 0, tot = 0;
  for (let k = 0, i = 0; k < N; k++) { let s = 0, h = 0; for (let j = 0; j < H; j++, i++) { lp += a * (y[i] - lp); s += lp * lp; const v = y[i] - lp; h += v * v; } s = Math.sqrt(s / H); h = Math.sqrt(h / H); o[k] = Math.max(0, s - p1) + 0.35 * Math.max(0, h - p2); p1 += 0.5 * (s - p1); p2 += 0.5 * (h - p2); tot += o[k]; }
  if (tot < 1e-3) return null; const m = tot / N; for (let k = 0; k < N; k++) o[k] -= m;
  const F = f => { const w = -2 * Math.PI * f / fr, cw = Math.cos(w), sw = Math.sin(w); let c = 1, s = 0, x = 0, z = 0; for (let k = 0; k < N; k++) { x += o[k] * c; z += o[k] * s; const q = c * cw - s * sw; s = c * sw + s * cw; c = q; } return [Math.hypot(x, z), Math.atan2(z, x)]; }, sc = b => { const f = b / 60; return (F(f)[0] + 0.55 * F(2 * f)[0] + 0.3 * F(4 * f)[0]) * Math.exp(-Math.pow(Math.log2(b / ref) / 0.42, 2)); };
  let best = 0, B = ref; for (let b = 76; b <= 164; b += 0.4) { const v = sc(b); if (v > best) { best = v; B = b; } } for (const st of [0.1, 0.02]) { let c0 = B; for (let b = c0 - st * 4; b <= c0 + st * 4.01; b += st) { const v = sc(b); if (v > best) { best = v; B = b; } } }
  const r = Math.round(B); B = Math.abs(B - r) < 0.07 ? r : Math.round(B * 100) / 100; const f = B / 60, per = 1 / f, A = F(f), sure = A[0] / (tot + 1e-9); let ph = (-A[1] / (2 * Math.PI * f)) % per; if (ph < 0) ph += per;
  // la phase au millimètre : on glisse la grille jusqu'à ce que les attaques tombent pile dessus
  let bs = -1e9, bp = ph; for (let d = -0.05; d <= 0.0501; d += 0.0025) { let v = 0; for (let q = ph + d; q < N / fr; q += per) { const k = q * fr, i = Math.floor(k); if (i >= 0 && i < N - 1) v += o[i] * (1 - k + i) + o[i + 1] * (k - i); } if (v > bs) { bs = v; bp = ph + d; } } ph = bp % per; if (ph < 0) ph += per; return {bpm: B, ph, sure};
}
// on garde 75 secondes en mono, au bon volume : de quoi faire danser sans vider la mémoire du téléphone
async function mysCut(raw, g) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; let oc = null; try { oc = new OC(1, MYR, MYR); } catch (e) { oc = new OC(1, 44100, 44100); } const b = await new Promise((res, rej) => { const p = oc.decodeAudioData(raw, res, rej); if (p && p.then) p.then(res, rej); }), R = b.sampleRate, n = Math.min(b.length, Math.floor(R * 75)), st = Math.min(Math.max(0, b.length - n), Math.floor(b.length * 0.2)), y = new Float32Array(n), k = b.numberOfChannels; let q = 0, mx = 0;
  if (n < R * 2) throw new Error('court'); for (let c = 0; c < k; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) y[i] += x[st + i] / k; } for (let i = 0; i < n; i++) { q += y[i] * y[i]; const v = Math.abs(y[i]); if (v > mx) mx = v; } if (mx < 1e-4) throw new Error('vide');
  const T = tempoOf(y, R, avg(GN[g].b)), vol = Math.min(0.98 / mx, 0.26 / Math.sqrt(q / n)), pcm = new Int16Array(n); for (let i = 0; i < n; i++) pcm[i] = Math.round(clamp(y[i] * vol, -1, 1) * 32767); return {pcm, sr: R, bpm: T && T.sure > 0.06 ? T.bpm : Math.round(avg(GN[g].b)), ph: T && T.sure > 0.06 ? T.ph : 0, ok: !!(T && T.sure > 0.06)};
}
const mysMk = (t, r) => { const m = AU.c.createBuffer(1, r.pcm.length, r.sr), y = m.getChannelData(0); for (let i = 0; i < y.length; i++) y[i] = r.pcm[i] / 32768; t.buf = m; return t; };
async function mysAdd(f, n, g) {
  if (!auGo(true)) throw new Error('Pas de son sur cet appareil'); const r = await mysCut(await f.arrayBuffer(), g), o = {id: 'my' + Math.random().toString(36).slice(2, 10), n: String(n || f.name || 'Mon son').replace(/\.[a-z0-9]{2,4}$/i, '').slice(0, 34), g, bpm: r.bpm, ph: r.ph, t: Date.now()}, t = mysOf(o); mysMk(t, r); t.sync = r.ok; MYS.L.push(t);
  try { const d = await mysDb(), x = d.transaction(['sons', 'pcm'], 'readwrite'); x.objectStore('sons').put(o); x.objectStore('pcm').put({id: o.id, pcm: r.pcm, sr: r.sr}); await new Promise((res, rej) => { x.oncomplete = res; x.onerror = x.onabort = () => rej(x.error); }); } catch (e) { toast('Le son est là pour cette fois, mais ce navigateur ne peut pas le garder'); } return t;
}
async function mysDec(t) { if (t.buf || !AU.c) return t; const d = await mysDb(), r = await new Promise((res, rej) => { const q = d.transaction('pcm').objectStore('pcm').get(t.id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); if (!r) throw new Error('perdu'); return mysMk(t, r); }
// un par un, pour ne pas étouffer le téléphone
async function mysAll() { for (const t of MYS.L.slice()) if (!t.buf) { try { await mysDec(t); } catch (e) {} } }
async function mysDel(id) { MYS.L = MYS.L.filter(x => x.id !== id); try { const d = await mysDb(); const x = d.transaction(['sons', 'pcm'], 'readwrite'); x.objectStore('sons').delete(id); x.objectStore('pcm').delete(id); } catch (e) {} }
