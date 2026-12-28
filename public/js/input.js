// Tastatur, Maus und Touch
import { clamp } from './util.js';
export const isTouch = () => matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* Zeiger schon weg */ } };
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.gas = 0; this.rev = 0; this.onKey = null; this.onLook = null; this.onZoom = null; this.enabled = true; this.canvas = canvas;
    addEventListener('keydown', (e) => { if (e.target.matches?.('input,select,textarea') && e.key !== 'Escape') return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k) && this.enabled) e.preventDefault(); if (!e.repeat) this.onKey?.(k, e); this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); const clear = () => { this.keys.clear(); this.gas = this.rev = 0; this.stick.x = this.stick.y = 0; this.resetStick?.(); }; addEventListener('blur', clear); document.addEventListener('visibilitychange', clear); this.clear = clear;
    const pts = new Map(); let pinch = 0; canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); grab(canvas, e.pointerId); pinch = 0; }); canvas.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.onZoom?.(pinch / d); pinch = d; } else this.onLook?.(dx * (e.pointerType === 'touch' ? 1.35 : 1), dy * (e.pointerType === 'touch' ? 1.2 : 1)); }); const up = (e) => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.onZoom?.(Math.exp(e.deltaY * 0.0011)); }, { passive: false }); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
  }
  bindStick(el, knob) {
    let id = null, cx = 0, cy = 0, R = 50; const mv = (e) => { let x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = -y; knob.style.transform = `translate(${x * R}px,${y * R}px)`; };
    this.resetStick = () => { id = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; el.classList.remove('on'); }; el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; grab(el, id); const b = el.getBoundingClientRect(); R = b.width * 0.36; cx = b.left + b.width / 2; cy = b.top + b.height / 2; el.classList.add('on'); mv(e); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (e.pointerId === id) this.resetStick(); });
  }
  bindHold(el, key) { const off = () => { this[key] = 0; el.classList.remove('on'); }; el.addEventListener('pointerdown', (e) => { e.preventDefault(); grab(el, e.pointerId); this[key] = 1; el.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, off); }
  read() {
    if (!this.enabled) return { steer: 0, drive: 0, brake: 1, walkX: 0, walkY: 0, run: false }; const K = this.keys, a = (...k) => (k.some((c) => K.has(c)) ? 1 : 0), x = a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft'), y = a('KeyW', 'ArrowUp') - a('KeyS', 'ArrowDown'); const dz = (v) => (Math.abs(v) < 0.08 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.08) / 0.92, 1.35));
    return { steer: clamp(-x - dz(this.stick.x), -1, 1), drive: clamp(y + this.gas - this.rev, -1, 1), brake: a('Space'), walkX: clamp(x + this.stick.x, -1, 1), walkY: clamp(y + this.stick.y, -1, 1), run: a('ShiftLeft', 'ShiftRight') > 0 || Math.hypot(this.stick.x, this.stick.y) > 0.95 };
  }
}
