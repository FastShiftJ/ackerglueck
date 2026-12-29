// Fahrphysik: Masse, Motorkraft, Federung, Anhänger mit Knickwinkel, Arbeitsgeräte
import * as THREE from '../vendor/three.min.js';
import { VEHICLES, IMPLEMENTS, PAINTS } from './data.js';
import * as models from './models.js';
import { heightAt, maskAt, clampToValley } from './terrain.js';
import { pushOut } from './colliders.js';
import { clamp, lerp, damp, wrapAngle, noise, PI } from './util.js';

const _v = new THREE.Vector3();
export const cargoSum = (c) => { let s = 0; for (const k in c) s += c[k]; return s; };
export const mainGood = (c) => { let b = null, m = 0.5; for (const k in c) if (c[k] > m) { m = c[k]; b = k; } return b; };

export class Implement {
  constructor(id, game) {
    this.id = id; this.game = game; Object.assign(this, IMPLEMENTS[id]); this.isTrailer = id === 'trailer';
    this.cargo = {}; this.on = false; this.low = 0; this.by = null; this.build(); this.home();
  }
  build(wide = false) {
    if (this.model) { this.game.scene.remove(this.model.root); this.model.root.traverse((o) => o.geometry?.dispose()); }
    this.big = wide; this.w = this.isTrailer ? 2.2 : wide ? this.wide : this.width; this.capacity = this.isTrailer ? (wide ? this.bigCap : this.cap) : 0;
    this.model = this.isTrailer ? models.trailer(wide) : models.implement(this.id, this.w); this.model.root.rotation.order = 'YXZ'; this.game.scene.add(this.model.root);
    this.fillShown = -1;
  }
  home() { [this.x, this.z, this.yaw] = this.start; this.by = null; this.on = false; this.low = 0; this.snap = 0; }
  get hitchPos() { return this.isTrailer ? [this.x + Math.sin(this.yaw) * this.model.hitchLen, this.z + Math.cos(this.yaw) * this.model.hitchLen] : [this.x, this.z]; }
  update(dt) {
    const v = this.by, r = this.model.root, m = this.model;
    this.low = damp(this.low, this.on ? 1 : 0, 5, dt); this.snap = Math.max(0, (this.snap || 0) - dt * 2.6);
    if (!v) {
      const y = heightAt(this.x, this.z);
      if (this.isTrailer) this.poseTrailer(); else { r.position.set(this.x, damp(r.position.y || y, y, 7, dt), this.z); r.rotation.set(0, this.yaw, 0); }
    } else if (this.isTrailer) {
      const hx = v.x + Math.sin(v.yaw) * v.hitchZ, hz = v.z + Math.cos(v.yaw) * v.hitchZ, L = m.hitchLen;
      let yaw = Math.atan2(hx - this.x, hz - this.z); const d = wrapAngle(yaw - v.yaw); if (Math.abs(d) > 1.35) yaw = v.yaw + Math.sign(d) * 1.35;
      let nx = hx - Math.sin(yaw) * L, nz = hz - Math.cos(yaw) * L;
      for (const o of [0, 1.7]) { const p = pushOut(nx + Math.sin(yaw) * o, nz + Math.cos(yaw) * o, 1.15); if (p.hit) { yaw = Math.atan2(hx - nx - p.x, hz - nz - p.z); nx = hx - Math.sin(yaw) * L; nz = hz - Math.cos(yaw) * L; if (Math.abs(v.v) > 1.5) v.v *= 0.93; } }
      if (this.snap > 0) { const k = 1 - this.snap; nx = lerp(this.x, nx, Math.max(k, 0.2)); nz = lerp(this.z, nz, Math.max(k, 0.2)); }
      const mv = (nx - this.x) * Math.sin(yaw) + (nz - this.z) * Math.cos(yaw); this.x = nx; this.z = nz; this.yaw = yaw; for (const w of m.wheels) w.spin.rotation.x += mv / w.r; this.poseTrailer();
    } else {
      const y = lerp(m.lift, m.lower, this.low), M = v.model.root; _v.set(0, y, v.hitchZ).applyMatrix4(M.matrixWorld);
      const k = 1 - this.snap; if (this.snap > 0) { r.position.lerp(_v, clamp(k * k + 0.05)); this.yaw += wrapAngle(v.yaw - this.yaw) * clamp(k * k + 0.05); r.rotation.set(0, this.yaw, 0); } else { r.position.copy(_v); r.rotation.copy(M.rotation); this.yaw = v.yaw; }
      this.x = r.position.x; this.z = r.position.z;
      for (const s of m.spin) { if (s.disc) { if (this.on) s.o.rotation.y += dt * 13 * s.disc; } else if (this.low > 0.5) s.o.rotation.x += v.v * dt / s.r; }
    }
    if (this.isTrailer) this.showFill();
    r.updateMatrixWorld();
  }
  poseTrailer() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), r = this.model.root, a = heightAt(this.x + c, this.z - s), b = heightAt(this.x - c, this.z + s), y = (a + b) / 2, f = heightAt(this.x + s * 3.8, this.z + c * 3.8);
    r.position.set(this.x, y, this.z); r.rotation.set(-Math.atan2(f - y, 3.8), this.yaw, Math.atan2(a - b, 2));
  }
  showFill() { const s = cargoSum(this.cargo) / this.capacity; if (Math.abs(s - this.fillShown) < 0.002) return; this.fillShown = s; showFill(this.model.fill, s, this.model.fillY, this.cargo); }
  // Zellen unter dem Gerät bearbeiten
  work(dx, dz) {
    if (!this.tool || !this.on || this.low < 0.75) return null;
    const g = this.game, n = Math.ceil(this.w / 0.25), s = Math.sin(this.yaw), c = Math.cos(this.yaw), steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.35)); let cnt = 0, fld = null;
    for (let q = 0; q < steps; q++) for (let i = 0; i <= n; i++) {
      const lx = -this.w / 2 + (i / n) * this.w, lz = this.id === 'plow' ? -0.85 - (i / n) * 2.3 : this.id === 'spreader' ? this.z0 - Math.sqrt(Math.max(0, 1 - (lx / this.w * 2) ** 2)) * 2.4 : IMPLEMENTS[this.id].z;
      const x = this.x + lx * c + lz * s - dx * q / steps, z = this.z - lx * s + lz * c - dz * q / steps, f = g.fieldAt(x, z);
      if (!f) continue; fld = f; if (!f.owned) continue; if (g.canWork && !g.canWork(this.tool)) continue; cnt += f.work(this.tool, x, z, g.state.seed);
    }
    return { cnt, fld };
  }
}
Implement.prototype.z0 = -1.4;
function showFill(m, s, range, cargo) { m.visible = s > 0.004; m.position.y = lerp(range[0], range[1], clamp(s)) - 0.02; m.scale.y = 0.4 + s * 0.8; const g = mainGood(cargo); if (g) m.material.color.set(({ wheat: '#dfae48', corn: '#f0bf30', potato: '#a87f50', sunflower: '#3b302a', flour: '#f1e9d6', egg: '#e9d2b4', milk: '#f4f4ee', wool: '#efe8da', truffle: '#4a382e' })[g]); }

export class Vehicle {
  constructor(id, game) {
    this.id = id; this.game = game; this.spec = VEHICLES[id]; this.name = this.spec.name; this.combine = this.spec.type === 'combine';
    this.model = this.combine ? models.combine() : models.tractor(id); this.model.root.rotation.order = 'YXZ'; game.scene.add(this.model.root);
    this.hitchZ = this.model.hitch ? this.model.hitch[2] : 0; this.cargo = {}; this.capacity = this.spec.tank || 0; this.owned = id === 't1'; this.L = this.combine ? -this.spec.L : this.spec.L;
    this.fillShown = -1; this.home();
  }
  repaint(p = '') { // baut das Modell in einer anderen Farbe neu auf
    if ((this.paint || '') === p) return; this.paint = p; const o = this.model, c = PAINTS.find((q) => q.id === p)?.c; const m = (this.model = this.combine ? models.combine(...(c || [])) : models.tractor(this.id, c)); m.root.rotation.order = 'YXZ'; this.game.scene.add(m.root); m.root.visible = o.root.visible;
    const P = this.game.player; if (P?.vehicle === this) m.body.add(P.m.g); if (this.blob) m.root.add(this.blob); this.game.scene.remove(o.root); o.root.traverse((q) => { if (q.geometry && q !== this.blob) q.geometry.dispose(); }); this.fillShown = -1; this.pose(); this.animate(0);
  }
  home() {
    [this.x, this.z, this.yaw] = this.spec.start; this.v = 0; this.steer = 0; this.thr = 0; this.rpm = 0; this.acc = 0; this.pit = 0; this.pitV = 0; this.rol = 0; this.rolV = 0; this.hv = 0; this.hvV = 0; this.imp = null; this.on = false; this.low = 0; this.pipe = 0; this.load = 0; this.trk = 0; this.settled = false; this.pose(0.016);
  }
  get available() { return this.owned || (this.id === 'h1' && this.game.state.rent > 0); }
  totalMass() { let m = this.spec.mass; if (this.capacity) m += cargoSum(this.cargo); if (this.imp) m += this.imp.mass + cargoSum(this.imp.cargo); return m; }
  update(dt, inp) {
    const S = this.spec, driver = !!inp, i = inp || { steer: 0, drive: 0, brake: 1 }, sp = Math.abs(this.v); this.driver = driver;
    this.model.root.visible = this.available || sp > 0.01; if (!driver && sp < 0.02 && this.settled) { this.rpm = damp(this.rpm, 0, 3, dt); this.acc = 0; this.animate(dt); return; }
    const m = this.totalMass(), road = Math.max(maskAt(this.x, this.z, 1) > 0.5 ? 1 : 0, maskAt(this.x, this.z, 2)), F = this.game.fieldAt(this.x, this.z), soil = F ? 1 : 0; this.road = road;
    let drive = clamp(i.drive, -1, 1), brake = i.brake || 0; if (drive > 0 && this.v < -0.25) { brake = drive; drive = 0; } else if (drive < 0 && this.v > 0.25) { brake = -drive; drive = 0; }
    this.thr = damp(this.thr, drive, Math.abs(drive) > Math.abs(this.thr) ? 3.2 : 6, dt);
    const tune = this.game.tuning || 1, vmax = (this.thr >= 0 ? S.vmax : S.vrev) * (road > 0.4 ? 1 : 0.8) * tune; let force = 0;
    force = this.thr * tune * Math.min(S.power / Math.max(sp, 1), S.mass * 3.1) * clamp(1.15 - Math.pow(sp / vmax, 4) * 1.15);
    const grad = (heightAt(this.x + Math.sin(this.yaw) * 1.5, this.z + Math.cos(this.yaw) * 1.5) - heightAt(this.x - Math.sin(this.yaw) * 1.5, this.z - Math.cos(this.yaw) * 1.5)) / 3;
    let a = force / m - (Math.abs(this.v) > 0.1 || Math.abs(this.thr) > 0.05 ? grad * 9.81 * 0.35 : 0);
    let res = (road > 0.4 ? 0.28 : 0.42 + soil * 0.1) + sp * 0.03 + (Math.abs(i.drive) < 0.05 ? 0.75 : 0) + brake * 4.6 * Math.sqrt(S.mass / m);
    // Arbeitswiderstand: das Gerät zieht spürbar
    this.load = damp(this.load, Math.abs(this.thr) * (0.25 + 0.5 * clamp(m / (S.mass * 2.5))), 3, dt); const wk = this.imp && this.imp.on && this.imp.low > 0.5 && this.imp.tool && F, hk = this.combine && this.on && F;
    if (wk || hk) { let lim = S.work * (wk && this.imp.big && this.id === 't1' ? 0.62 : wk && this.imp.id === 'spreader' ? 1.4 : 1); if (sp > lim) res += (sp - lim) * 4.5; if (wk) res += this.imp.drag * 0.5; this.load = Math.min(1, this.load + dt * 2.5 * (wk ? this.imp.drag : 0.7)); }
    const dv = res * dt; let nv = this.v + a * dt; nv = Math.abs(nv) <= dv && Math.abs(this.thr) < 0.12 ? 0 : nv - Math.sign(nv) * Math.min(dv, Math.abs(nv)); this.acc = damp(this.acc, (nv - this.v) / dt, 9, dt); this.v = nv;
    const smax = S.steer / (1 + (sp / 7.5) ** 2 * 0.9), st = clamp(i.steer, -1, 1) * smax, rate = (1.9 - Math.min(0.8, sp * 0.07)) * dt; this.steer += clamp(st - this.steer, -rate, rate);
    const yr = this.v * Math.tan(this.steer) / S.L; this.yawRate = yr; this.yaw = wrapAngle(this.yaw + yr * dt); const ox = this.x, oz = this.z; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; this.collide();
    this.dx = this.x - ox; this.dz = this.z - oz; const tgt = driver ? 0.16 + 0.62 * clamp(Math.max(sp / S.vmax, Math.abs(this.thr) * 0.55)) + 0.2 * this.load : 0; this.rpm = damp(this.rpm, tgt, 3.5, dt);
    // Federung
    const rough = (1 - road) * (0.35 + soil * 0.5) + 0.12, bump = (noise(this.x * 1.3, this.z * 1.3) - 0.5) * rough * Math.min(sp, 6), br2 = (noise(this.x * 0.9 + 40, this.z * 0.9) - 0.5) * rough * Math.min(sp, 6);
    const spr = (p, v, t, k, c) => { const A = (t - this[p]) * k - this[v] * c; this[v] += A * dt; this[p] += this[v] * dt; }, soft = 1.0 + 1500 / S.mass;
    spr('pit', 'pitV', clamp(-this.acc * 0.0125 * soft + bump * 0.012, -0.07, 0.07), 70, 8.5); spr('rol', 'rolV', clamp(-this.v * yr * 0.011 * soft + br2 * 0.014, -0.08, 0.08), 60, 7.5); spr('hv', 'hvV', bump * 0.03, 110, 10);
    this.settled = !driver && sp < 0.02 && Math.abs(this.pitV) + Math.abs(this.rolV) < 0.01; this.pose(dt); this.animate(dt);
  }
  collide() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); let px = 0, pz = 0, hit = false;
    for (const [o, r] of this.model.circles) {
      const x = this.x + s * o, z = this.z + c * o, p = pushOut(x + px, z + pz, r); if (p.hit) { px += p.x; pz += p.z; hit = true; }
      for (const v of this.game.vehicles) { if (v === this || !v.available) continue; for (const [o2, r2] of v.model.circles) { const dx = x + px - v.x - Math.sin(v.yaw) * o2, dz = z + pz - v.z - Math.cos(v.yaw) * o2, d = Math.hypot(dx, dz); if (d < r + r2 && d > 0.01) { px += dx / d * (r + r2 - d); pz += dz / d * (r + r2 - d); hit = true; } } }
      const t = this.game.trailer; if (t && t.by !== this && Math.abs(t.x - x) < 6) for (const o2 of [-1, 1.2]) { const dx = x + px - t.x - Math.sin(t.yaw) * o2, dz = z + pz - t.z - Math.cos(t.yaw) * o2, d = Math.hypot(dx, dz); if (d < r + 1.05 && d > 0.01) { px += dx / d * (r + 1.05 - d); pz += dz / d * (r + 1.05 - d); hit = true; } }
    }
    if (hit) { const l = Math.hypot(px, pz) || 1, into = -(px * s + pz * c) / l * Math.sign(this.v); if (into > 0.3) { if (Math.abs(this.v) > 1.6) this.game.onBump?.(Math.abs(this.v)); this.v *= 1 - into * 0.75; } this.x += px; this.z += pz; }
    if (clampToValley(this)) this.v *= 0.9;
  }
  pose() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), W = this.model.wheels, r = this.model.root, h = W.map((w) => heightAt(this.x + w.x * c + w.z * s, this.z - w.x * s + w.z * c)), a = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, y0 = lerp(a, b, -W[0].z / (W[2].z - W[0].z)), tw = W[0].x * 2;
    const px = -Math.atan((b - a) / (W[2].z - W[0].z)), rz = Math.atan((h[0] - h[1]) / tw); r.position.set(this.x, y0, this.z); r.rotation.set(px, this.yaw, rz); this.model.body.rotation.set(this.pit, 0, this.rol); this.model.body.position.y = clamp(this.hv, -0.05, 0.06); r.updateMatrixWorld(true);
  }
  animate(dt) {
    const M = this.model; for (const w of M.wheels) { w.spin.rotation.x += this.v * dt / w.r; if (w.steer) w.piv.rotation.y = this.steer * w.steer; } M.steerWheel.rotation.z = -this.steer * 5.5;
    if (this.combine) { this.low = damp(this.low, this.on ? 1 : 0, 3.5, dt); M.header.position.y = lerp(0.75, 0.04, this.low); M.header.rotation.x = lerp(-0.1, 0, this.low); if (this.on) M.reel.rotation.x += dt * (2.5 + Math.abs(this.v)); this.pipe = damp(this.pipe, this.unloading ? 1 : 0, 3, dt); if (this.unloading && this.pipe < 0.1) { const t = this.game.trailer; this.pipeSide = (t.x - this.x) * Math.cos(this.yaw) - (t.z - this.z) * Math.sin(this.yaw) >= 0 ? -1.45 : 1.45; } M.pipe.rotation.y = lerp(0, this.pipeSide || -1.45, this.pipe);
      const f = cargoSum(this.cargo) / this.capacity; if (Math.abs(f - this.fillShown) > 0.003) { this.fillShown = f; showFill(M.fill, f, [3.0, 3.5], this.cargo); } }
    if (this.rpm > 0.03) { const j = Math.sin(performance.now() * 0.055) * 0.0022 * (this.spec.tone > 0.9 ? 0.6 : 1.4) * (1.2 - this.rpm); this.model.body.position.y += j; }
  }
  // Ernte entlang des Schneidwerks
  harvest() {
    if (!this.on || this.low < 0.7) return null; const g = this.game, w = 4.5, n = 20, s = Math.sin(this.yaw), c = Math.cos(this.yaw); let kg = 0, crop = null, room = this.capacity - cargoSum(this.cargo), fld = null;
    for (let i = 0; i <= n; i++) for (const lz of [3.05, 3.4]) { const lx = -w / 2 + w * i / n, x = this.x + lx * c + lz * s, z = this.z - lx * s + lz * c, f = g.fieldAt(x, z); if (!f) continue; fld = f; if (!f.owned || room - kg < 1.5) continue; const y = f.work('harvest', x, z); if (y) { kg += y; crop = f.harvested; } }
    return { kg, crop, full: room - kg < 1.5, fld };
  }
  world(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(this.model.body.matrixWorld); }
}
