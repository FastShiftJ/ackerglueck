// Pflanzenmodelle: 4 Sorten × 4 Stufen × 2 Detailgrade. Eine Instanz deckt 1 m² ab.
import * as THREE from '../vendor/three.min.js';
import { Builder, blade, newPart, partGeo } from './geo.js';
import { rng } from './util.js';

function wheat(st, lo, R) {
  const P = newPart(), n = lo ? [5, 6, 6, 7][st] : [12, 17, 17, 18][st];
  const len = [0.2, 0.46, 0.84, 0.92][st], c0 = ['#4f8a2c', '#3d7a25', '#4f8030', '#a8792c'][st], c1 = ['#86bd48', '#7db544', '#9ab44c', '#d9a640'][st];
  for (let i = 0; i < n; i++) {
    const x = ((i % 3) + R() * 0.9) / 3 - 0.5 + 0.05, z = R() - 0.5, a = R() * 6.28, l = len * (0.82 + R() * 0.3), w = lo ? 0.09 : [0.045, 0.05, 0.045, 0.04][st];
    blade(P, x, 0, z, a, l, w, 0.12 + R() * 0.22, c0, c1, 0.8, st > 0 && !lo ? 2 : 1, st === 3 ? 0.08 : 0.04);
    if (st >= 2) { // Ähre
      const lean = 0.18, ex = x + Math.cos(a) * l * lean, ez = z + Math.sin(a) * l * lean, e = lo ? 0.075 : 0.05;
      const g = new THREE.OctahedronGeometry(1, 0), B = new Builder(); B.parts.m = P;
      B.add(g, st === 2 ? '#a9bd5a' : R() > 0.5 ? '#e9bd55' : '#dba63c', ex, l * 0.96, ez, { sx: e, sy: 0.14, sz: e, rz: -Math.cos(a) * 0.35, rx: Math.sin(a) * 0.35 });
    }
  }
  return P;
}
function corn(st, lo, R) {
  const P = newPart(), B = new Builder(); B.parts.m = P;
  const H = [0.26, 0.85, 1.85, 2.15][st], plants = [[0.02, -0.25], [-0.02, 0.27]], ripe = st === 3;
  const g0 = ripe ? '#6f8a30' : '#3a7526', g1 = ripe ? '#b9a848' : '#74ad38';
  for (const [x, z] of plants) {
    const h = H * (0.92 + R() * 0.16);
    if (st > 0) B.add(new THREE.CylinderGeometry(0.018, 0.034, h * 0.95, lo ? 3 : 5, 1, true), ripe ? '#a2a04a' : '#5d9235', x, h * 0.47, z);
    const n = lo ? [2, 3, 5, 5][st] : [5, 7, 12, 11][st]; let a = R() * 6.28;
    for (let i = 0; i < n; i++) {
      a += 2.6 + R() * 0.8; const t = st === 0 ? 0.02 : 0.1 + 0.78 * i / n;
      blade(P, x, h * t, z, a, [0.26, 0.56, 0.92, 0.92][st] * (1 - t * 0.35), [0.07, 0.13, 0.19, 0.18][st] * (lo ? 1.5 : 1), 0.72, g0, g1, 0.7, lo ? 1 : 3, ripe ? 0.75 : 0.5);
    }
    if (st >= 2) {
      for (let i = 0; i < (lo ? 2 : 4); i++) blade(P, x, h * 0.92, z, R() * 6.28, 0.32, 0.045, 0.35, ripe ? '#b8883c' : '#b9b45a', ripe ? '#d8a94c' : '#ddd27a', 0.8);
      for (let i = 0; i < (ripe ? 2 : 1); i++) {
        const b = R() * 6.28 + i * 3, y = h * (0.42 + i * 0.1);
        B.add(new THREE.ConeGeometry(0.06, 0.3, lo ? 4 : 6), ripe ? '#ffcb2b' : '#8fbb52', x + Math.cos(b) * 0.09, y + 0.05, z + Math.sin(b) * 0.09, { rz: -Math.cos(b) * 0.4, rx: Math.sin(b) * 0.4 });
        if (ripe && !lo) blade(P, x + Math.cos(b) * 0.05, y - 0.13, z + Math.sin(b) * 0.05, b, 0.3, 0.14, 0.45, '#a9b455', '#d6cd86', 0.6);
      }
    }
  }
  return P;
}
function potato(st, lo, R) {
  const P = newPart(), B = new Builder(); B.parts.m = P;
  const ripe = st === 3, r = [0.13, 0.27, 0.36, 0.34][st], h = [0.12, 0.28, 0.42, 0.3][st];
  const cols = ripe ? ['#9a9440', '#b7a24a', '#8a8238'] : ['#3f7d33', '#4d9140', '#356d2e'];
  for (const [x, z] of [[0, -0.25], [0.03, 0.26]]) {
    const n = lo ? [4, 6, 8, 7][st] : [8, 15, 22, 18][st];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + R(), q = Math.sqrt((i + 0.5) / n) * r, y = h * (1.05 - (q / r) * 0.75) * (0.6 + R() * 0.4), c = cols[i % 3];
      blade(P, x + Math.cos(a) * q * 0.5, y * 0.45, z + Math.sin(a) * q * 0.5, a, [0.14, 0.24, 0.3, 0.28][st], [0.09, 0.15, 0.19, 0.17][st] * (lo ? 1.6 : 1), 0.5 + (q / r) * 0.35, c, ripe ? '#cdb865' : '#74b355', 0.8, lo ? 1 : 2, ripe ? 0.5 : 0.2);
    }
    if (st === 2) for (let i = 0; i < (lo ? 2 : 4); i++) { const a = R() * 6.28, q = R() * r * 0.8; B.add(new THREE.OctahedronGeometry(lo ? 0.06 : 0.045, 0), R() > 0.4 ? '#fdf6ff' : '#c9a2e0', x + Math.cos(a) * q, h * 1.02 + R() * 0.05, z + Math.sin(a) * q, { sy: 0.5 }); }
    if (ripe) for (let i = 0; i < (lo ? 2 : 4); i++) { const a = R() * 6.28; B.add(new THREE.SphereGeometry(0.085, lo ? 4 : 6, lo ? 3 : 5), R() > 0.5 ? '#d2a468' : '#bf9056', x + Math.cos(a) * 0.3, 0.05, z + Math.sin(a) * 0.27, { sx: 1.3, sy: 0.85 }); }
  }
  return P;
}
function sunflower(st, lo, R) {
  const P = newPart(), B = new Builder(); B.parts.m = P;
  const H = [0.22, 0.72, 1.45, 1.85][st], g0 = '#3d7629', g1 = '#74ab3e';
  for (const [x, z, k] of [[0.02, -0.26, 1], [-0.04, 0.25, 0.9]]) {
    const h = H * k * (0.94 + R() * 0.12);
    if (st > 0) B.add(new THREE.CylinderGeometry(0.02, 0.034, h, lo ? 3 : 5, 1, true), '#5f8f38', x, h / 2, z);
    const n = lo ? [2, 3, 4, 4][st] : [4, 7, 10, 10][st];
    for (let i = 0; i < n; i++) { const t = st === 0 ? 0.1 : 0.15 + 0.68 * i / n; blade(P, x, h * t, z, i * 2.4 + R(), [0.18, 0.36, 0.5, 0.5][st], [0.1, 0.24, 0.36, 0.36][st] * (lo ? 1.3 : 1), 0.75, g0, st === 3 ? '#8fae48' : g1, 0.75, lo ? 1 : 2, 0.35); }
    // Köpfe schauen alle nach Süden, leicht nach unten geneigt
    const hx = x, hy = h + 0.02, hz = z + 0.07, tilt = 1.05 + R() * 0.25, ry = (R() - 0.5) * 0.7;
    if (st === 2) B.add(new THREE.SphereGeometry(0.1, 6, 5), '#86a93f', hx, hy, hz, { sy: 0.75 });
    if (st === 3) {
      const np = lo ? 7 : 14, o = { rx: tilt, ry };
      const pg = new THREE.BufferGeometry(), pp = [], nn = [], ix = [];
      for (let i = 0; i < np; i++) { const a = i / np * 6.283, w = lo ? 0.42 : 0.24, r = 0.25 + (i % 2) * 0.03; pp.push(Math.cos(a - w) * 0.12, 0.012, Math.sin(a - w) * 0.12, Math.cos(a + w) * 0.12, 0.012, Math.sin(a + w) * 0.12, Math.cos(a) * r, 0.03, Math.sin(a) * r); for (let q = 0; q < 3; q++) nn.push(0, 1, 0); ix.push(i * 3, i * 3 + 2, i * 3 + 1); }
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); pg.setIndex(ix);
      B.add(pg, '#ffc21a', hx, hy, hz, o);
      B.add(new THREE.CylinderGeometry(0.125, 0.11, 0.05, lo ? 6 : 10), '#5a3517', hx, hy, hz, o);
      if (!lo) B.add(new THREE.CylinderGeometry(0.06, 0.07, 0.065, 8), '#7d5426', hx, hy, hz, o);
    }
  }
  return P;
}
const FN = [wheat, corn, potato, sunflower], cache = {};
export function cropGeo(crop, stage, lo) {
  const k = crop * 8 + stage * 2 + (lo ? 1 : 0);
  return (cache[k] ||= partGeo(FN[crop](stage, lo, rng(50 + crop * 10 + stage))));
}
