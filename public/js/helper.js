// Helfer bearbeiten ein Feld selbstständig in Bahnen
import * as models from './models.js';
import { IMPLEMENTS } from './data.js';
import { heightAt } from './terrain.js';
import { person } from './models.js';
import { wrapAngle, damp } from './util.js';

const W = { plow: 3.0, sow: 3.4, fert: 7.5, harvest: 4.2 }, IMP = { plow: 'plow', sow: 'seeder', fert: 'spreader' };
export const HELP = { plow: { name: 'Pflügen', cost: 0.09 }, sow: { name: 'Säen', cost: 0.07 }, fert: { name: 'Düngen', cost: 0.05 }, harvest: { name: 'Ernten', cost: 0.12 } };
export const HELPER_NAMES = ['Mattis', 'Ylva', 'Bosse'];
export class Helper {
  constructor(game, s) { this.game = game; Object.assign(this, { i: 0, s: 0, got: 0 }, s); this.f = game.fields[this.field]; this.yaw = null; this.setup(); }
  setup() {
    this.dispose(); const t = this.tasks[this.i], harv = t === 'harvest', m = (this.model = harv ? models.combine('#5c9aa0', '#23484d') : models.tractor('t2')); m.root.rotation.order = 'YXZ'; this.game.scene.add(m.root); const p = person({ shirt: ['#5a8f5c', '#b05c86', '#4f6fa8'][this.who % 3], hat: '#c9d4da', straw: this.who !== 1 }); p.g.position.set(m.seat[0], m.seat[1] - 0.52, m.seat[2]); p.legs.forEach((l) => { l.rotation.x = -1.35; }); p.arms.forEach((a) => { a.rotation.x = -1.05; }); m.body.add(p.g);
    if (!harv) { const id = IMP[t]; this.imp = models.implement(id, IMPLEMENTS[id].width); this.imp.root.position.set(0, this.imp.lower, m.hitch[2]); m.root.add(this.imp.root); } this.path = this.makePath(W[t]);
  }
  makePath(w) { // Bahnen entlang der langen Seite, Wenden im Halbkreis
    const f = this.f, ax = f.w >= f.d, L = ax ? f.w : f.d, B = ax ? f.d : f.w, n = Math.ceil(B / w), st = B / n, P = [], ov = 3.5; for (let k = 0; k < n; k++) { const b = (k + 0.5) * st, dir = k % 2 === 0, A = dir ? -ov : L + ov, E = dir ? L + ov : -ov; const seg = Math.ceil((L + 2 * ov) / 2); for (let i = 0; i <= seg; i++) P.push([A + (E - A) * i / seg, b, 1]); if (k < n - 1) for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; P.push([E + (dir ? 1 : -1) * Math.sin(a) * st * 1.1, b + st / 2 - Math.cos(a) * st / 2, 0]); } }
    return P.map(([l, b, o]) => (ax ? [f.x0 + l, f.z0 + b, o] : [f.x0 + b, f.z0 + l, o]));
  }
  get progress() { return (this.i + this.s / (this.path.length - 1)) / this.tasks.length; }
  update(dt) {
    const P = this.path, i = Math.min(P.length - 2, this.s | 0), a = P[i], b = P[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01, u = this.s - i, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, V = 4.7, ty = Math.atan2(b[0] - a[0], b[1] - a[1]); this.s += V * dt / d; if (this.yaw === null) this.yaw = ty; this.yaw = wrapAngle(this.yaw + wrapAngle(ty - this.yaw) * (1 - Math.exp(-7 * dt)));
    const m = this.model, s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.x = x; this.z = z; const y = heightAt(x, z), L = m.wheels[2].z, yf = heightAt(x + s * L, z + c * L), yl = heightAt(x + c, z - s), yr = heightAt(x - c, z + s); m.root.position.set(x, y, z); m.root.rotation.set(-Math.atan2((yf - y) * Math.sign(L), Math.abs(L)), this.yaw, Math.atan2(yl - yr, 2)); for (const w of m.wheels) w.spin.rotation.x += V * dt / w.r;
    const t = this.tasks[this.i], on = a[2] && b[2]; if (m.header) { m.header.position.y = damp(m.header.position.y, on ? 0.04 : 0.6, 4, dt); m.reel.rotation.x += dt * 7; } if (this.imp) { this.imp.root.position.y = damp(this.imp.root.position.y, on ? this.imp.lower : this.imp.lift, 4, dt); for (const q of this.imp.spin) if (q.disc) q.o.rotation.y += dt * 13 * q.disc; else q.o.rotation.x += V * dt / q.r; }
    if (on) { const w = W[t] + 0.5, n = Math.ceil(w / 0.25), off = t === 'harvest' ? 3.2 : -2.4, bx = Math.sin(ty), bz = Math.cos(ty); for (let k = 0; k <= n; k++) { const q = -w / 2 + w * k / n, px = x + q * bz + bx * off, pz = z - q * bx + bz * off, r = this.f.work(t, px, pz, this.crop); if (r && t === 'harvest') this.game.helperHarvest(this, r, this.f.harvested); } this.dust = (this.dust || 0) - dt; if (this.dust < 0) { this.dust = 0.07; this.game.workFx(t, x + bx * off, z + bz * off, this.yaw, W[t], y); } }
    if (this.s >= P.length - 1) { this.i++; this.s = 0; this.yaw = null; if (this.i >= this.tasks.length) { this.dispose(); return true; } this.setup(); } return false;
  }
  dispose() { if (this.model) { this.game.scene.remove(this.model.root); this.model.root.traverse((o) => o.geometry?.dispose()); this.model = null; } this.imp = null; }
  save() { const { field, tasks, i, s, crop, who, got } = this; return { field, tasks, i, s, crop, who, got }; }
}
