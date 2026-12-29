// Zum Weiterspielen: Tagesaufgabe, Erfolge mit Sternen, Dorffest, Treckerrennen
import * as D from './data.js';
import { seasonOf, seasonKey, dayInSeason, isFestDay } from './season.js';
import { heightAt } from './terrain.js';
import { clamp, dist2, eur, fmt } from './util.js';

const { GOODS, ANIMALS, SEASONS, FESTS, RACE, RANKS, FEST_SPOT, amt } = D, S = (g) => g.state.stats;
const u = (n, t) => `${fmt(n)} ${t}`;
export const ACHIEVEMENTS = [
  { id: 'plow', icon: 'field', name: 'Furchenmeister', tiers: [1500, 10000, 40000], val: (g) => S(g).plowed, text: (n) => `${u(n, 'm²')} pflügen` },
  { id: 'harvest', icon: 'wheat', name: 'Erntezeit', tiers: [1000, 15000, 80000], val: (g) => S(g).harvested, text: (n) => `${u(n, 'kg')} ernten` },
  { id: 'crops', icon: 'sunflower', name: 'Bunte Felder', tiers: [2, 3, 4], val: (g) => D.CROPS.filter((c) => S(g)['h_' + c.id] > 1).length, text: (n) => `${n} verschiedene Sorten selbst ernten` },
  { id: 'money', icon: 'coin', name: 'Guter Riecher', tiers: [2000, 20000, 100000], val: (g) => S(g).earned, text: (n) => `${eur(n)} einnehmen` },
  { id: 'orders', icon: 'orders', name: 'Auf Zuruf', tiers: [1, 8, 25], val: (g) => S(g).orders, text: (n) => (n === 1 ? 'Einen Auftrag erledigen' : `${n} Aufträge erledigen`) },
  { id: 'fields', icon: 'map', name: 'Großes Tal', tiers: [2, 4, 6], val: (g) => g.fields.filter((f) => f.owned).length, text: (n) => `${n} Felder besitzen` },
  { id: 'machines', icon: 'tractor', name: 'Volle Halle', tiers: [2, 3, 4], val: (g) => g.vehicles.filter((v) => v.owned).length, text: (n) => `${n} Fahrzeuge besitzen` },
  { id: 'buildings', icon: 'barn', name: 'Bauherr', tiers: [1, 3, 5], val: (g) => Object.values(g.state.buildings).filter(Boolean).length, text: (n) => (n === 1 ? 'Ein Gebäude bauen' : `${n} Gebäude bauen`) },
  { id: 'animals', icon: 'cow', name: 'Volles Haus', tiers: [6, 12, 24], val: (g) => Object.keys(ANIMALS).reduce((a, k) => a + g.state[k], 0), text: (n) => `${n} Tiere halten` },
  { id: 'egg', icon: 'egg', name: 'Eierkorb', tiers: [30, 200, 800], val: (g) => S(g).c_egg, text: (n) => `${n} Eier sammeln` },
  { id: 'milk', icon: 'milk', name: 'Milchbart', tiers: [100, 800, 3000], val: (g) => S(g).c_milk, text: (n) => `${u(n, 'l')} Milch melken` },
  { id: 'wool', icon: 'wool', name: 'Warme Socken', tiers: [15, 80, 300], val: (g) => S(g).c_wool, text: (n) => `${n} kg Wolle scheren` },
  { id: 'truffle', icon: 'truffle', name: 'Feine Nase', tiers: [5, 25, 80], val: (g) => S(g).c_truffle, text: (n) => `${n} Trüffel finden` },
  { id: 'flour', icon: 'flour', name: 'Mehlstaub', tiers: [200, 2000, 8000], val: (g) => S(g).flour, text: (n) => `${u(n, 'kg')} Mehl mahlen lassen` },
  { id: 'daily', icon: 'check', name: 'Tagwerk', tiers: [1, 5, 15], val: (g) => S(g).daily, text: (n) => (n === 1 ? 'Eine Tagesaufgabe schaffen' : `${n} Tagesaufgaben schaffen`) },
  { id: 'fest', icon: 'flag', name: 'Festkomitee', tiers: [1, 6, 15], val: (g) => S(g).fest, text: (n) => (n === 1 ? 'Einen Festwunsch erfüllen' : `${n} Festwünsche erfüllen`) },
  { id: 'race', icon: 'trophy', name: 'Bleifuß', tiers: [1, 2, 3], val: (g) => g.state.race.medal, text: (n) => `Beim Treckerrennen ${['Bronze', 'Silber', 'Gold'][n - 1]} holen` },
  { id: 'km', icon: 'enter', name: 'Kilometerfresser', tiers: [5, 25, 80], val: (g) => S(g).km, text: (n) => `${n} km fahren` },
  { id: 'year', icon: 'spring', name: 'Übers Jahr', tiers: [2, 4, 8], val: (g) => seasonKey(g.state) + 1, text: (n) => `${n} Jahreszeiten erleben` },
];
export const MAX_STARS = ACHIEVEMENTS.length * 3;
const tierOf = (a, g) => { const v = a.val(g) || 0; let n = 0; while (n < 3 && v >= a.tiers[n]) n++; return n; };
export const rankOf = (stars) => { let r = 0; while (r < RANKS.length - 1 && stars >= RANKS[r + 1].need) r++; return r; };

// Tagesaufgaben: ok prüft, ob die Aufgabe heute überhaupt machbar ist
const own = (g) => g.fields.filter((f) => f.owned), area = (g, fn) => own(g).reduce((a, f) => a + f.area * fn(f.stats), 0);
const DAILY = {
  plowed: { goal: (g) => 400 + 100 * own(g).length, ok: (g, n) => area(g, (s) => 1 - s.plowed) > n * 1.3, text: (n) => `Pflüge ${fmt(n)} m² Boden`, unit: 'm²' },
  harvested: { goal: (g) => 250 + 150 * own(g).length, ok: (g, n) => area(g, (s) => (s.growth > 0.4 ? s.sown : 0)) * 0.8 > n, text: (n) => `Ernte ${fmt(n)} kg`, unit: 'kg' },
  earned: { goal: (g) => 100 + 100 * own(g).length, ok: () => true, text: (n) => `Nimm ${eur(n)} ein`, unit: '€' },
  c_egg: { goal: (g) => 6 + 2 * g.state.hen, ok: (g) => g.state.hen > 0, text: (n) => `Sammle ${n} Eier`, unit: 'Eier' },
  c_milk: { goal: (g) => 20 * g.state.cow, ok: (g) => g.state.cow > 0, text: (n) => `Melke ${n} l Milch`, unit: 'l' },
  c_wool: { goal: (g) => 3 * g.state.sheep, ok: (g) => g.state.sheep > 0, text: (n) => `Schere ${n} kg Wolle`, unit: 'kg' },
  c_truffle: { goal: (g) => g.state.pig, ok: (g) => g.state.pig > 0, text: (n) => `Sammle ${n} Trüffel`, unit: 'Trüffel' },
  orders: { goal: () => 1, ok: (g) => g.state.orders.length > 0, text: () => 'Erledige einen Auftrag aus dem Dorf', unit: 'Auftrag' },
  km: { goal: () => 2, ok: () => true, text: (n) => `Fahr ${n} km durchs Tal`, unit: 'km' },
};

const LEN = RACE.reduce((a, p, i) => (i ? a + dist2(p[0], p[1], RACE[i - 1][0], RACE[i - 1][1]) : 0), 0);
export const raceTimes = (v, tune = 1) => { const p = 9 + 0.85 * LEN / (v.spec.vmax * tune); return { gold: p * 1.07, silver: p * 1.25, bronze: p * 1.6 }; };

export const ProgressMixin = {
  count(k, n) { const s = this.state.stats; s[k] = (s[k] || 0) + n; },
  get stars() { return Object.values(this.state.ach || {}).reduce((a, b) => a + b, 0); },
  get rank() { return rankOf(this.stars); },
  // nach Laden und bei jedem neuen Rang
  applyRank() { const r = this.rank; this.tuning = r >= 3 ? 1.12 : 1; if (!this.dog.on && r >= 2) this.dog.home(); this.dog.m.g.visible = r >= 2; for (const v of this.vehicles) v.repaint(v.owned ? this.state.paint[v.id] || '' : ''); },
  initProgress(loaded) {
    const s = this.state; this.race = null; this.party = 0; this.rockets = []; this.pT = 0;
    if (!s.ach) { s.ach = {}; for (const a of ACHIEVEMENTS) { const t = tierOf(a, this); if (t) s.ach[a.id] = t; } if (loaded && this.stars) setTimeout(() => this.toast(`Deine bisherige Arbeit zählt: ${this.stars} Sterne. Schau im Hofbuch unter Ziele.`, 'good'), 900); }
    this.applyRank();
  },
  progress(dt) {
    const s = this.state; if (this.race) this.raceStep(dt); this.fireworks(dt); this.pT -= dt; if (this.pT > 0 || s.tut >= 0) return; this.pT = 0.4;
    if (s.mark !== s.day) this.newDay();
    const d = s.daily; if (d && !d.done && this.dailyGot >= d.goal - 1e-6) { d.done = true; this.count('daily', 1); this.earn(d.pay); this.audio.play('good'); this.toast(`Tagesaufgabe geschafft! Dafür gibt es ${eur(d.pay)}.`, 'good'); this.save(); }
    for (const a of ACHIEVEMENTS) { const t = tierOf(a, this), o = s.ach[a.id] || 0; if (t <= o) continue; const r = this.rank; s.ach[a.id] = t; this.audio.play('star'); this.toast(`Erfolg „${a.name}“: ${t} von 3 Sternen.`, 'good'); if (this.rank > r) { const R = RANKS[this.rank]; this.applyRank(); this.toast(`Neuer Rang ${R.name}! Freigeschaltet: ${R.gift}.`, 'good'); this.audio.play('fanfare'); } this.save(); break; }
    if (this.festNow && s.hour > 20.5 && s.hour < 23.6) this.party = Math.max(this.party, 1);
  },
  get dailyGot() { const d = this.state.daily; return d ? Math.max(0, (this.state.stats[d.k] || 0) - d.base) : 0; },
  newDay() {
    const s = this.state, k = seasonKey(s), first = s.mark === undefined; s.mark = s.day;
    if (s.seenSeason !== k) { if (!first) { const Z = SEASONS[seasonOf(s)]; this.toast(`Es ist ${Z.name}. ${Z.text}`, 'good'); } s.seenSeason = k; }
    const F = FESTS[seasonOf(s)]; if (isFestDay(s)) { this.openFest(); this.toast(`Heute ist ${F.name} im Dorf!`, 'good'); } else if (dayInSeason(s) === D.SEASON_DAYS - 1) { const G = this.festGoods(); this.toast(`Morgen ist ${F.name}. Das Dorf wünscht sich ${G.map((g) => GOODS[g].name).join(', ').replace(/, ([^,]*)$/, ' und $1')}.`); }
    const L = Object.keys(DAILY).filter((q) => q !== s.daily?.k && DAILY[q].ok(this, DAILY[q].goal(this))), q = L[Math.random() * L.length | 0]; s.daily = { k: q, goal: DAILY[q].goal(this), base: s.stats[q] || 0, pay: 60 + 40 * own(this).length, done: false }; this.emit('tut');
  },
  dailyText() { const d = this.state.daily, Q = DAILY[d?.k]; if (!Q) return null; const got = Math.min(d.goal, this.dailyGot), n = (v) => (d.k === 'km' ? v.toFixed(1).replace('.', ',') : fmt(Math.floor(v))); return { text: Q.text(d.goal), got: `${n(got)} von ${n(d.goal)} ${Q.unit}`, share: got / d.goal, done: d.done, pay: d.pay }; },

  // ---------- Dorffest ----------
  get festNow() { const s = this.state; return s.tut < 0 && isFestDay(s) && s.hour >= 7; },
  festGoods() { const s = this.state, z = seasonOf(s), G = [...FESTS[z].goods]; if (z === 1 && s.cow) G.push('milk'); if (z === 2 && s.pig) G.push('truffle'); if (z === 3 && s.sheep) G.push('wool'); return G; },
  openFest() { const s = this.state, k = seasonKey(s); if (s.fest?.key === k) return; const m = 1 + (own(this).length - 1) * 0.2; s.fest = { key: k, prize: 0, L: this.festGoods().map((g) => { const b = D.FEST_AMOUNT[g], a = D.inBasket(g) ? b : Math.round(b * m / 10) * 10; return { g, a, got: 0, pay: Math.round(a * GOODS[g].price * 2.1 / 5) * 5 }; }) }; },
  get festBonus() { return 150 + 50 * own(this).length; },
  festDeliver(i) {
    const s = this.state, o = s.fest?.L[i]; if (!o || !this.festNow || o.got >= o.a) return; const k = this.take(this.containers(FEST_SPOT.x, FEST_SPOT.z, 22), o.g, o.a - o.got); if (k < 0.5) { this.toast(`Du hast ${D.NONE[o.g]} dabei.`, 'bad'); return; } o.got += k;
    if (o.got >= o.a - 0.5) { o.got = o.a; this.count('fest', 1); this.earn(o.pay); this.audio.play('coin'); this.toast(`Das Dorf freut sich und zahlt ${eur(o.pay)}.`, 'good'); if (s.fest.L.every((q) => q.got >= q.a)) { this.earn(this.festBonus); this.party = 14; this.audio.play('fanfare'); this.toast(`Alle Festwünsche erfüllt! Dafür gibt es ${eur(this.festBonus)} extra und ein Feuerwerk.`, 'good'); } } else { this.audio.play('hitch'); this.toast(`${fmt(o.got)} von ${amt(fmt(o.a), o.g)} abgegeben.`); } this.save();
  },
  fireworks(dt) {
    const P = this.particles, C = ['#ff5a4d', '#ffd24a', '#6fd3ff', '#b98cff', '#8cff9a', '#ff9ad5'], R = Math.random, far = dist2(this.player.x, this.player.z, FEST_SPOT.x, FEST_SPOT.z);
    if (this.party > 0 && far < 260) { this.party -= dt; this.fwT = (this.fwT || 0) - dt; if (this.fwT < 0) { this.fwT = 0.7 + R() * 1.3; const x = FEST_SPOT.x + (R() - 0.5) * 34, z = FEST_SPOT.z - 10 + (R() - 0.5) * 24; this.rockets.push({ x, z, y: heightAt(x, z) + 1, v: 27 + R() * 7, t: 1.15 + R() * 0.35, e: 0, c: C[R() * C.length | 0], c2: C[R() * C.length | 0] }); this.audio.play('whistle', clamp(1.1 - far / 220)); } }
    for (let i = this.rockets.length - 1; i >= 0; i--) { const r = this.rockets[i]; r.t -= dt; r.y += r.v * dt; r.v -= 9 * dt; r.e -= dt; if (r.e < 0) { r.e = 0.03; P.add(r.x, r.y, r.z, (R() - 0.5) * 0.6, -2, (R() - 0.5) * 0.6, '#ffd9a0', 0.32, 0.5, { alpha: 0.9, solid: 2 }); } if (r.t > 0) continue; this.rockets.splice(i, 1); this.audio.play('boom', clamp(1.1 - far / 220)); const n = 80, v = 9 + R() * 4; for (let k = 0; k < n; k++) { const a = R() * 6.283, b = Math.acos(2 * R() - 1), w = v * (k % 4 ? 1 : 0.55); P.add(r.x, r.y, r.z, Math.sin(b) * Math.cos(a) * w, Math.cos(b) * w + 1.5, Math.sin(b) * Math.sin(a) * w, k % 4 ? r.c : r.c2, 0.55, 1.5 + R() * 0.7, { grav: 4.5, alpha: 1, solid: 2 }); } }
  },

  // ---------- Treckerrennen ----------
  startRace(id) {
    const v = this.vehicles.find((q) => q.id === id); if (!v?.owned || v.combine || !this.festNow) return false; if (this.player.vehicle) this.leaveSeat(); if (v.imp) { v.imp.by = null; v.imp.on = false; v.imp = null; }
    const way = (o) => RACE.some((p) => dist2(o.x, o.z, p[0], p[1]) < 7); for (const q of this.vehicles) if (q !== v && q.available && way(q)) this.recall(q.id); for (const i of Object.values(this.imps)) if (!i.by && way(i)) this.recallImp(i.id); // Strecke frei räumen
    const [a, b] = RACE; Object.assign(v, { x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), v: 0, steer: 0, thr: 0, settled: false }); v.pose(0.016); this.enter(v); this.cam.mode = 'out'; this.cam.yaw = v.yaw; this.cam.off = 0; this.race = { v, i: 1, t: -3.4, beep: 4 }; this.emit('tut'); return true;
  },
  raceStep(dt) {
    const r = this.race, V = r.v, s = this.state; if (this.player.vehicle !== V) return this.endRace('Rennen abgebrochen.'); const o = r.t; r.t += dt;
    if (r.t < 0) { V.v = 0; V.thr = 0; V.x = RACE[0][0]; V.z = RACE[0][1]; const c = Math.ceil(-r.t); if (c < r.beep && c <= 3) { r.beep = c; this.audio.play('beep'); this.emit('count', String(c)); } return; } if (o < 0) { this.audio.play('go'); this.emit('count', 'Los!'); }
    const p = RACE[r.i]; if (dist2(V.x, V.z, p[0], p[1]) < 6) { r.i++; if (r.i < RACE.length) { this.audio.play('gate'); return; } const T = raceTimes(V, this.tuning), m = r.t <= T.gold ? 3 : r.t <= T.silver ? 2 : r.t <= T.bronze ? 1 : 0, n = [null, 'bronze', 'silver', 'gold'][m], b = s.race.best[V.id], rec = !b || r.t < b; if (rec) s.race.best[V.id] = +r.t.toFixed(2); s.race.medal = Math.max(s.race.medal, m); const w = n ? Math.max(0, D.RACE_PRIZE[n] - (s.fest?.prize || 0)) : 0; if (w) { s.fest.prize += w; this.earn(w); } this.audio.play(m ? 'fanfare' : 'good'); if (m === 3) this.party = 4; this.count('races', 1); const time = r.t.toFixed(1).replace('.', ','); this.endRace(`${time} Sekunden${n ? `, das ist ${D.MEDALS[n]}!${w ? ` ${eur(w)} Preisgeld.` : ''}` : '. Für Bronze musst du schneller sein.'}`, m ? 'good' : ''); this.save(); }
    else if (r.t > 240) this.endRace('Das Rennen ist vorbei. Versuch es noch einmal.');
  },
  endRace(t, c = '') { this.race = null; this.toast(t, c); this.emit('tut'); },
  raceInfo() { const r = this.race; if (!r) return null; const p = RACE[Math.min(r.i, RACE.length - 1)], T = raceTimes(r.v, this.tuning), f = (x) => Math.floor(x); return { race: true, title: 'Treckerrennen', step: `Tor ${r.i} von ${RACE.length - 1}`, text: `Gold unter ${f(T.gold)} s, Silber unter ${f(T.silver)} s, Bronze unter ${f(T.bronze)} s`, time: Math.max(0, r.t), target: { x: p[0], z: p[1] } }; },
  guide() { return this.tutInfo() || this.raceInfo(); },
};
