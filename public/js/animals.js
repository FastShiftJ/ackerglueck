// Hühner, Kühe, Schafe, Schweine und Hofhund Krümel
import * as models from './models.js';
import * as THREE from '../vendor/three.min.js';
import { heightAt } from './terrain.js';
import { pushOut } from './colliders.js';
import { COOP_PEN, PASTURE, SHEEP_PEN, PIG_PEN } from './data.js';
import { clamp, damp, wrapAngle } from './util.js';

const MAKE = { hen: (i) => models.hen(i % 3 !== 1), cow: (i) => models.cow(i % 2 === 0), sheep: (i) => models.sheep(i % 3 === 0), pig: (i) => models.pig(i % 3 !== 1) };
const inset = (P, a, b, c, d) => [P.x0 + a, P.z0 + b, P.x1 - c, P.z1 - d];
const BOX = { hen: inset(COOP_PEN, 1, 1, 1, 1), cow: inset(PASTURE, 2.5, 2.5, 4, 2.5), sheep: inset(SHEEP_PEN, 2, 9, 2, 3.2), pig: inset(PIG_PEN, 1.6, 3, 1.6, 5.6) };
const SPEED = { hen: 0.7, cow: 0.55, sheep: 0.75, pig: 0.8 };
class Critter {
  constructor(scene, kind, i) {
    const box = BOX[kind], R = Math.random; this.kind = kind; this.box = box; this.m = MAKE[kind](i); scene.add(this.m.g); this.x = box[0] + R() * (box[2] - box[0]); this.z = box[1] + R() * (box[3] - box[1]); this.yaw = R() * 6; this.t = R() * 4; this.st = 0; this.ph = R() * 9; this.pick(); this.s = 0.92 + R() * 0.16; this.m.g.scale.setScalar(this.s); this.hop = 0;
  }
  pick() { const b = this.box; this.tx = b[0] + Math.random() * (b[2] - b[0]); this.tz = b[1] + Math.random() * (b[3] - b[1]); }
  update(dt, scare, fill) {
    const hen = this.kind === 'hen', small = hen || this.kind === 'pig'; this.t -= dt; if (this.t <= 0) { this.st = this.st ? 0 : Math.random() < 0.65 ? 1 : 0; this.t = this.st ? 2 + Math.random() * 4 : (small ? 1.5 : 4) + Math.random() * (small ? 4 : 9); if (this.st) this.pick(); if (this.kind === 'sheep' && this.st && Math.random() < 0.3) this.hop = 1; }
    let sp = 0; const dx = this.tx - this.x, dz = this.tz - this.z; let run = false;
    if (scare && (hen || this.kind === 'sheep')) { const a = this.x - scare.x, b = this.z - scare.z, d = Math.hypot(a, b); if (d < (hen ? 1.8 : 2.4)) { run = true; this.yaw = Math.atan2(a, b); } }
    if (this.st || run) { if (!run && Math.hypot(dx, dz) < 0.4) this.st = 0; else { sp = SPEED[this.kind] * (run ? 2.6 : 1); if (!run) this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 2.4); this.x += Math.sin(this.yaw) * sp * dt; this.z += Math.cos(this.yaw) * sp * dt; } }
    const b = this.box; this.x = clamp(this.x, b[0], b[2]); this.z = clamp(this.z, b[1], b[3]); this.ph += dt * (sp ? (hen ? 13 : this.kind === 'cow' ? 5 : 8.5) * (run ? 1.8 : 1) : 1.6); const g = this.m.g; let up = sp && hen ? Math.abs(Math.sin(this.ph)) * 0.03 : 0; if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.2); up += Math.sin(this.hop * Math.PI) * 0.28; }
    g.position.set(this.x, heightAt(this.x, this.z) + up, this.z); g.rotation.set(0, this.yaw, sp && hen ? Math.sin(this.ph) * 0.05 : 0); const h = this.m.head;
    if (hen) { const pk = !sp && Math.sin(this.ph * 1.1) > 0.1; h.rotation.x = damp(h.rotation.x, pk ? 1.5 + Math.sin(this.ph * 9) * 0.25 : 0, 10, dt); h.position.z = 0.17 + (sp ? Math.sin(this.ph) * 0.02 : 0); return; }
    const G = this.m.graze || [1.42, 0.88, 0.98, 1.12, 0.95], pig = this.kind === 'pig', gr = !sp && Math.sin(this.ph * 0.23) > -0.4; h.rotation.x = damp(h.rotation.x, gr ? G[4] + (pig ? Math.sin(this.ph * 7) * 0.18 : 0) : Math.sin(this.ph * 0.5) * 0.06, pig ? 8 : 2, dt); h.position.y = damp(h.position.y, gr ? G[2] : G[0], 2, dt); h.position.z = damp(h.position.z, gr ? G[3] : G[1], 2, dt); h.rotation.z = gr ? Math.sin(this.ph * 2.2) * 0.04 : 0;
    this.m.legs.forEach((l, i) => { l.rotation.x = sp ? Math.sin(this.ph + (i % 3 ? Math.PI : 0)) * 0.38 : damp(l.rotation.x, 0, 6, dt); }); if (this.m.wool) { const k = 0.8 + 0.34 * clamp(fill); this.m.wool.scale.set(k, k, 0.9 + 0.16 * clamp(fill)); }
  }
}
export class Dog {
  constructor(game) { this.game = game; this.m = models.dog(); this.m.g.visible = false; game.scene.add(this.m.g); this.home(); this.ph = 0; this.happy = 0; this.bark = 8; }
  home() { this.x = -15.6; this.z = -10.6; this.yaw = 0.4; this.v = 0; }
  get on() { return this.m.g.visible; }
  pet() { this.happy = 2.6; this.game.audio.play('dog'); for (let i = 0; i < 5; i++) this.game.particles.add(this.x + (Math.random() - 0.5) * 0.5, this.m.g.position.y + 0.8, this.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4, 1 + Math.random() * 0.5, (Math.random() - 0.5) * 0.4, '#ff6a7d', 0.13, 1.3, { alpha: 0.95, solid: 1 }); }
  update(dt) {
    if (!this.on) return; const P = this.game.player, d = Math.hypot(P.x - this.x, P.z - this.z), walk = !P.vehicle && d < 60; let tx = -15.6, tz = -10.6; if (walk) { tx = P.x - Math.sin(P.yaw + 0.5) * 1.7; tz = P.z - Math.cos(P.yaw + 0.5) * 1.7; }
    this.happy = Math.max(0, this.happy - dt); const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz); let want = l > (this.v > 0.4 ? 0.5 : 1.7) ? clamp(l * 1.5, 1.2, walk ? 7.4 : 4) : 0; if (this.happy) want = 0; this.v = damp(this.v, want, 6, dt);
    if (this.v > 0.15) { this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 7); this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; const p = pushOut(this.x, this.z, 0.25); this.x += p.x; this.z += p.z; } else if (walk) this.yaw += wrapAngle(Math.atan2(P.x - this.x, P.z - this.z) - this.yaw) * Math.min(1, dt * 3);
    this.ph += dt * (this.v > 0.15 ? 5 + this.v * 2.1 : 2.2); const g = this.m.g, k = clamp(this.v / 2), jump = this.happy ? Math.abs(Math.sin(this.happy * 7)) * 0.16 : 0; g.position.set(this.x, heightAt(this.x, this.z) + Math.abs(Math.sin(this.ph)) * 0.05 * k + jump, this.z); g.rotation.set(this.v > 4 ? Math.sin(this.ph * 2) * 0.06 : 0, this.yaw, 0);
    this.m.legs.forEach((q, i) => { q.rotation.x = Math.sin(this.ph + (i % 3 ? Math.PI : 0)) * 0.75 * k; }); this.m.tail.rotation.z = Math.sin(performance.now() * (this.happy || d < 4 ? 0.022 : 0.008)) * 0.6; this.m.head.rotation.x = Math.sin(this.ph * 0.6) * 0.05; this.m.head.rotation.z = !k ? Math.sin(this.ph * 0.31) * 0.12 : 0;
    this.bark -= dt; if (this.bark < 0) { this.bark = 14 + Math.random() * 25; if (d < 14 && !P.vehicle) this.game.audio.play('dog'); }
  }
}
export class Animals {
  constructor(scene) {
    this.scene = scene; this.list = { hen: [], cow: [], sheep: [], pig: [] }; const m = new THREE.Matrix4(), eg = new THREE.SphereGeometry(0.05, 7, 6); eg.scale(1, 1.3, 1); this.eggs = new THREE.InstancedMesh(eg, new THREE.MeshLambertMaterial({ color: '#f3dcc0' }), 12); for (let i = 0; i < 12; i++) this.eggs.setMatrixAt(i, m.makeTranslation(-26.4 + (i % 4) * 0.13 - 0.18, heightAt(-26, 9) + 1.72 + 0.06, 9.4 + ((i / 4) | 0) * 0.13)); this.eggs.count = 0; this.eggs.frustumCulled = false; scene.add(this.eggs);
    // Trüffel liegen sichtbar im Gehege
    const tg = new THREE.IcosahedronGeometry(0.11, 1), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const k = 0.9 + 0.2 * Math.abs(Math.sin(tp.getX(i) * 91 + tp.getY(i) * 57 + tp.getZ(i) * 33)); tp.setXYZ(i, tp.getX(i) * k, tp.getY(i) * k, tp.getZ(i) * k); } tg.computeVertexNormals(); this.truffles = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: '#4d3a2f' }), 24); const b = BOX.pig; for (let i = 0; i < 24; i++) { const x = b[0] + ((i * 0.618) % 1) * (b[2] - b[0]), z = b[1] + ((i * 0.381 + 0.2) % 1) * (b[3] - b[1]); this.truffles.setMatrixAt(i, m.makeTranslation(x, heightAt(x, z) + 0.05, z)); } this.truffles.count = 0; this.truffles.frustumCulled = false; scene.add(this.truffles);
  }
  get hens() { return this.list.hen; } get cows() { return this.list.cow; }
  sync(s) { for (const k in this.list) { const l = this.list[k], n = s[k]; while (l.length < n) l.push(new Critter(this.scene, k, l.length)); while (l.length > n) this.scene.remove(l.pop().m.g); } }
  update(dt, scare, s) { const f = s.wool / 60; for (const k in this.list) for (const a of this.list[k]) a.update(dt, scare, f); this.eggs.count = Math.min(12, Math.ceil(s.eggs / 3)); this.truffles.count = Math.min(24, Math.floor(s.truffles)); }
}
