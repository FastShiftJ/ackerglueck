// Kleine Mathe-Helfer
export const PI = Math.PI, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrapAngle = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

const h2 = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const hash2 = h2;
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), fx), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), fx), fy);
}
export function fbm(x, y, o = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; }
  return s / n;
}
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function rectDist(px, pz, x0, z0, x1, z1) {
  return Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1));
}

const nf = new Intl.NumberFormat('de-DE'), nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt = (n) => nf.format(Math.round(n));
export const eur = (n) => nf.format(Math.round(n)) + ' €';
export const eur2 = (n) => nf2.format(n) + ' €';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Uint8Array <-> Base64 mit einfacher Lauflängen-Kodierung (für Spielstände)
export function packBytes(arr) {
  const out = [];
  for (let i = 0; i < arr.length;) {
    let n = 1;
    while (n < 255 && i + n < arr.length && arr[i + n] === arr[i]) n++;
    out.push(n, arr[i]); i += n;
  }
  let s = '';
  for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.slice(i, i + 8192));
  return btoa(s);
}
export function unpackBytes(str, target) {
  const s = atob(str); let p = 0;
  for (let i = 0; i < s.length; i += 2) {
    const n = s.charCodeAt(i), v = s.charCodeAt(i + 1);
    for (let k = 0; k < n && p < target.length; k++) target[p++] = v;
  }
  return target;
}
