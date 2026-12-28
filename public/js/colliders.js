// Kollisionen: Kreise und gedrehte Rechtecke in einem Raster
const G = 12, grid = new Map(), all = [];
const key = (i, j) => i * 4096 + j;
function insert(c, R) {
  all.push(c);
  for (let i = Math.floor((c.x - R) / G); i <= Math.floor((c.x + R) / G); i++) for (let j = Math.floor((c.z - R) / G); j <= Math.floor((c.z + R) / G); j++) {
    const k = key(i + 2048, j + 2048); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(c);
  }
  return c;
}
export const addCircle = (x, z, r, h = 3) => insert({ x, z, r, h, on: true }, r + 4);
export function addBox(x, z, w, d, yaw = 0, h = 6) {
  return insert({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), h, on: true, box: true }, Math.hypot(w, d) / 2 + 4);
}
const EMPTY = [];
const near = (x, z) => grid.get(key(Math.floor(x / G) + 2048, Math.floor(z / G) + 2048)) || EMPTY;
const out = { x: 0, z: 0, hit: false };
// Schiebt einen Kreis aus allen Hindernissen heraus
export function pushOut(x, z, r) {
  out.x = 0; out.z = 0; out.hit = false;
  for (const c of near(x, z)) {
    if (!c.on) continue;
    const dx = x + out.x - c.x, dz = z + out.z - c.z;
    if (c.box) {
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const px = Math.max(-c.hw, Math.min(c.hw, lx)), pz = Math.max(-c.hd, Math.min(c.hd, lz));
      let ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez), p;
      if (d >= r) continue;
      if (d < 1e-4) { // Mittelpunkt liegt im Rechteck
        const ax = c.hw - Math.abs(lx), az = c.hd - Math.abs(lz);
        if (ax < az) { ex = Math.sign(lx) || 1; ez = 0; p = ax + r; } else { ex = 0; ez = Math.sign(lz) || 1; p = az + r; }
      } else { ex /= d; ez /= d; p = r - d; }
      out.x += (ex * c.c + ez * c.s) * p; out.z += (-ex * c.s + ez * c.c) * p; out.hit = true;
    } else {
      const d = Math.hypot(dx, dz), R = r + c.r; if (d >= R || d < 1e-5) continue;
      out.x += dx / d * (R - d); out.z += dz / d * (R - d); out.hit = true;
    }
  }
  return out;
}
export function blocked(x, y, z, groundY) { // für die Kamera
  for (const c of near(x, z)) {
    if (!c.on || !c.box || c.h < 2.4 || y - groundY > c.h) continue;
    const dx = x - c.x, dz = z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
    if (Math.abs(lx) < c.hw + 0.3 && Math.abs(lz) < c.hd + 0.3) return true;
  }
  return false;
}
export const isFree = (x, z, r) => !pushOut(x, z, r).hit;
