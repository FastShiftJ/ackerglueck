// Spielfigur und Kamera
import * as THREE from '../vendor/three.min.js';
import { person } from './models.js';
import { heightAt, clampToValley } from './terrain.js';
import { pushOut, blocked } from './colliders.js';
import { clamp, damp, wrapAngle, lerp } from './util.js';

export class Player {
  constructor(game) { this.game = game; this.m = person({}); game.scene.add(this.m.g); this.home(); }
  home() { this.x = -9.5; this.z = 27; this.yaw = 0.4; this.v = 0; this.ph = 0; this.vehicle = null; this.y = heightAt(this.x, this.z); }
  update(dt, inp, camYaw) {
    const g = this.m.g, V = this.vehicle; if (V) { // sitzt im Fahrzeug
      const s = V.model.seat, r = V.model.body; g.visible = !(this.game.cam.mode === 'cab'); if (g.parent !== r) r.add(g); g.position.set(s[0], s[1] - 0.52, s[2]); g.rotation.set(0, 0, 0); this.m.legs.forEach((l) => { l.rotation.x = -1.35; }); this.m.arms.forEach((a, i) => { a.rotation.x = -1.05 + (i ? 1 : -1) * V.steer * 0.35; }); this.x = V.x; this.z = V.z; this.yaw = V.yaw; return;
    }
    if (g.parent !== this.game.scene) this.game.scene.add(g); let mx = inp.walkX, mz = inp.walkY; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const mag = Math.min(1, l), sp = mag * (inp.run ? 6.6 : 4.6);
    if (mag > 0.08) { const a = camYaw + Math.atan2(-mx, mz); this.yaw += wrapAngle(a - this.yaw) * Math.min(1, dt * 11); } this.v = damp(this.v, sp, 9, dt); this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
    const p = pushOut(this.x, this.z, 0.35); this.x += p.x; this.z += p.z; for (const v of this.game.vehicles) if (v.available) for (const [o, r] of v.model.circles) { const dx = this.x - v.x - Math.sin(v.yaw) * o, dz = this.z - v.z - Math.cos(v.yaw) * o, d = Math.hypot(dx, dz), R = r + 0.25; if (d < R && d > 0.01) { this.x += dx / d * (R - d); this.z += dz / d * (R - d); } } clampToValley(this);
    this.y = damp(this.y, heightAt(this.x, this.z), 16, dt); const st = Math.floor(this.ph / Math.PI); this.ph += this.v * dt * 2.35; if (Math.floor(this.ph / Math.PI) !== st && this.v > 1) this.game.audio.play('step'); const w = clamp(this.v / 3), s = Math.sin(this.ph) * 0.75 * w; this.m.legs[0].rotation.x = s; this.m.legs[1].rotation.x = -s; this.m.arms[0].rotation.x = -s * 0.8; this.m.arms[1].rotation.x = s * 0.8; g.position.set(this.x, this.y + Math.abs(Math.cos(this.ph)) * 0.04 * w, this.z); g.rotation.set(0.05 * w, this.yaw, 0); g.visible = this.game.cam.mode !== 'cab';
  }
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
export class CameraRig {
  constructor(cam) { this.cam = cam; this.mode = 'out'; this.yaw = 0.3; this.off = 0; this.pitch = 0.36; this.zoom = 1; this.idle = 9; this.lx = 0; this.ly = 0; this.t = new THREE.Vector3(); this.dist = 6; this.first = true; }
  toggle() { this.mode = this.mode === 'out' ? 'cab' : 'out'; this.off = 0; this.lx = this.ly = 0; this.first = true; }
  look(dx, dy) { this.idle = 0; if (this.mode === 'cab') { this.lx = clamp(this.lx - dx * 0.0042, -2.6, 2.6); this.ly = clamp(this.ly - dy * 0.0036, -0.75, 0.7); } else { this.off = wrapAngle(this.off - dx * 0.0052); this.pitch = clamp(this.pitch + dy * 0.0042, 0.06, 1.25); } }
  update(dt, P) {
    const c = this.cam, V = P.vehicle; this.idle += dt;
    if (this.mode === 'cab') {
      if (V) { V.world(V.model.eye, _p); V.model.body.getWorldQuaternion(_q); c.position.copy(_p); if (this.idle > 2.5 && Math.abs(V.v) > 1) { this.lx = damp(this.lx, 0, 2, dt); this.ly = damp(this.ly, 0, 2, dt); } _e.set(this.ly - V.model.look, this.lx + V.steer * 0.18, 0); c.quaternion.copy(_q).multiply(FLIP).multiply(_q.setFromEuler(_e)); }
      else { this.yaw = wrapAngle(this.yaw + this.off); this.off = 0; this.yaw += this.lx; this.lx = 0; c.position.set(P.x + Math.sin(P.yaw) * 0.12, P.y + 1.66, P.z + Math.cos(P.yaw) * 0.12); _e.set(this.ly, this.yaw + Math.PI, 0); c.quaternion.setFromEuler(_e); }
      const f = innerWidth > innerHeight ? 68 : 82; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } if (c.near !== 0.08) { c.near = 0.08; c.updateProjectionMatrix(); } return;
    }
    const f = innerWidth > innerHeight ? 52 : 66; if (c.fov !== f || c.near !== 0.3) { c.fov = f; c.near = 0.3; c.updateProjectionMatrix(); } let tx, ty, tz, want, yaw;
    if (V) { const tr = V.imp?.isTrailer, base = V.model.cam + (tr ? 3 : 0); want = base + (V.imp && !tr ? 2.6 : 0); if (this.idle > 2.2 && Math.abs(V.v) > 0.8) this.off = damp(this.off, 0, 1.6, dt); this.yaw += wrapAngle(V.yaw - this.yaw) * (1 - Math.exp(-(2.2 + Math.abs(V.v) * 0.12) * dt)); yaw = this.yaw + this.off; const k = V.combine ? -0.4 : tr ? -1.6 : V.imp ? -0.7 : 0.4; tx = V.x + Math.sin(V.yaw) * k; tz = V.z + Math.cos(V.yaw) * k; ty = V.model.root.position.y + 1.7; }
    else { want = 5.4; this.yaw = wrapAngle(this.yaw + this.off); this.off = 0; if (this.idle > 1 && P.v > 1) { const d = wrapAngle(P.yaw - this.yaw); if (Math.abs(d) < 2.3) this.yaw += d * (1 - Math.exp(-0.9 * dt)); } yaw = this.yaw; tx = P.x; tz = P.z; ty = P.y + 1.35; }
    want *= this.zoom * (innerWidth < innerHeight ? 1.18 : 1); if (this.first) { this.t.set(tx, ty, tz); this.dist = want; if (V) this.yaw = V.yaw; this.first = false; } this.t.x = damp(this.t.x, tx, 14, dt); this.t.y = damp(this.t.y, ty, 7, dt); this.t.z = damp(this.t.z, tz, 14, dt);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), dx = -Math.sin(yaw) * cp, dz = -Math.cos(yaw) * cp; let d = want; for (let s = 1.5; s < want; s += 0.45) { const x = this.t.x + dx * s, z = this.t.z + dz * s, y = this.t.y + sp * s, gy = heightAt(x, z); if (blocked(x, y, z, gy)) { d = Math.max(1.6, s - 0.6); break; } }
    this.dist = d < this.dist ? damp(this.dist, d, 14, dt) : damp(this.dist, d, 2.5, dt); const x = this.t.x + dx * this.dist, z = this.t.z + dz * this.dist; let y = this.t.y + sp * this.dist; y = Math.max(y, heightAt(x, z) + 0.7); c.position.set(x, y, z); c.lookAt(this.t.x, this.t.y + 0.35, this.t.z);
  }
}
export const lerpAngle = (a, b, t) => a + wrapAngle(b - a) * t; export { lerp };
