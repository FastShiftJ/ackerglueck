// Hühner im Auslauf, Kühe auf der Weide
import * as models from './models.js';
import * as THREE from '../vendor/three.min.js';
import { heightAt } from './terrain.js';
import { COOP_PEN, PASTURE } from './data.js';
import { damp, wrapAngle } from './util.js';

class Critter {
  constructor(scene, kind, i, box) { this.kind = kind; this.box = box; this.m = kind === 'hen' ? models.hen(i % 3 !== 1) : models.cow(i % 2 === 0); scene.add(this.m.g); const R = Math.random; this.x = box[0] + R() * (box[2] - box[0]); this.z = box[1] + R() * (box[3] - box[1]); this.yaw = R() * 6; this.t = R() * 4; this.st = 0; this.ph = R() * 9; this.pick(); this.s = 0.92 + R() * 0.16; this.m.g.scale.setScalar(this.s); }
  pick() { const b = this.box; this.tx = b[0] + Math.random() * (b[2] - b[0]); this.tz = b[1] + Math.random() * (b[3] - b[1]); }
  update(dt, hungry, scare) {
    const hen = this.kind === 'hen'; this.t -= dt; if (this.t <= 0) { this.st = this.st ? 0 : Math.random() < 0.65 ? 1 : 0; this.t = this.st ? 2 + Math.random() * 4 : (hen ? 1.5 : 4) + Math.random() * (hen ? 4 : 9); if (this.st) this.pick(); } let sp = 0; const dx = this.tx - this.x, dz = this.tz - this.z; let run = false;
    if (scare && hen) { const a = this.x - scare.x, b = this.z - scare.z, d = Math.hypot(a, b); if (d < 1.8) { run = true; this.yaw = Math.atan2(a, b); } }
    if (this.st || run) { if (!run && Math.hypot(dx, dz) < 0.4) this.st = 0; else { sp = (hen ? 0.7 : 0.55) * (run ? 2.6 : 1); if (!run) this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 2.4); this.x += Math.sin(this.yaw) * sp * dt; this.z += Math.cos(this.yaw) * sp * dt; } }
    const b = this.box; this.x = Math.min(b[2], Math.max(b[0], this.x)); this.z = Math.min(b[3], Math.max(b[1], this.z)); this.ph += dt * (sp ? (hen ? 13 : 5) * (run ? 1.8 : 1) : 1.6); const g = this.m.g; g.position.set(this.x, heightAt(this.x, this.z) + (sp && hen ? Math.abs(Math.sin(this.ph)) * 0.03 : 0), this.z); g.rotation.set(0, this.yaw, sp && hen ? Math.sin(this.ph) * 0.05 : 0);
    const h = this.m.head; if (hen) { const pk = !sp && Math.sin(this.ph * 1.1) > 0.1; h.rotation.x = damp(h.rotation.x, pk ? 1.5 + Math.sin(this.ph * 9) * 0.25 : 0, 10, dt); h.position.z = 0.17 + (sp ? Math.sin(this.ph) * 0.02 : 0); } else { const gr = !sp && Math.sin(this.ph * 0.23) > -0.4; h.rotation.x = damp(h.rotation.x, gr ? 0.95 : Math.sin(this.ph * 0.5) * 0.06, 2, dt); h.position.y = damp(h.position.y, gr ? 0.98 : 1.42, 2, dt); h.position.z = damp(h.position.z, gr ? 1.12 : 0.88, 2, dt); h.rotation.z = gr ? Math.sin(this.ph * 2.2) * 0.04 : 0; this.m.legs.forEach((l, i) => { l.rotation.x = sp ? Math.sin(this.ph + (i % 3 ? Math.PI : 0)) * 0.38 : damp(l.rotation.x, 0, 6, dt); }); }
  }
}
export class Animals {
  constructor(scene) { this.scene = scene; this.hens = []; this.cows = []; const eg = new THREE.SphereGeometry(0.05, 7, 6); eg.scale(1, 1.3, 1); this.eggs = new THREE.InstancedMesh(eg, new THREE.MeshLambertMaterial({ color: '#f3dcc0' }), 12); const m = new THREE.Matrix4(); for (let i = 0; i < 12; i++) this.eggs.setMatrixAt(i, m.makeTranslation(-26.4 + (i % 4) * 0.13 - 0.18, heightAt(-26, 9) + 1.72 + 0.06, 9.4 + ((i / 4) | 0) * 0.13)); this.eggs.count = 0; this.eggs.frustumCulled = false; scene.add(this.eggs); }
  sync(h, c) { const f = (l, n, k, b) => { while (l.length < n) l.push(new Critter(this.scene, k, l.length, b)); while (l.length > n) this.scene.remove(l.pop().m.g); }; const C = COOP_PEN, P = PASTURE; f(this.hens, h, 'hen', [C.x0 + 1, C.z0 + 1, C.x1 - 1, C.z1 - 1]); f(this.cows, c, 'cow', [P.x0 + 2.5, P.z0 + 2.5, P.x1 - 4, P.z1 - 2.5]); }
  update(dt, scare, eggs) { for (const a of this.hens) a.update(dt, false, scare); for (const a of this.cows) a.update(dt); this.eggs.count = Math.min(12, Math.ceil(eggs / 3)); }
}
