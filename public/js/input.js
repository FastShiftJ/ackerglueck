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
  // Controller: Achsen und Tasten; Tastendrücke laufen über dieselben Wege wie die Tastatur
  pollPad(dt, root) {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.buttons.length > 9); if (!p) { this.pad = null; return; } const ax = (i) => { const v = p.axes[i] || 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; }, b = (i) => p.buttons[i]?.value || 0, o = this.padOld || [], n = p.buttons.map((q) => q.pressed), hit = (i) => n[i] && !o[i]; this.padOld = n;
    this.pad = { x: ax(0), y: -ax(1), gas: b(7), rev: b(6) }; if (n.some(Boolean)) this.onPad?.(); if (ax(2) || ax(3)) this.onLook?.(ax(2) * dt * 520, ax(3) * dt * 380);
    if (root) { // Fenster und Menü: Steuerkreuz wählt, A drückt, B schließt
      const L = [...root.querySelectorAll('button:not([disabled]),input')].filter((e) => e.offsetParent), i = L.indexOf(document.activeElement), t = this.padT = (this.padT || 0) - dt, d = (n[13] || n[15] || this.pad.y < -0.6 ? 1 : 0) - (n[12] || n[14] || this.pad.y > 0.6 ? 1 : 0); if (!d) this.padT = 0; else if (t <= 0 && L.length) { this.padT = 0.2; const e = L[i < 0 ? 0 : (i + d + L.length) % L.length]; e.focus(); e.scrollIntoView({ block: 'nearest' }); } if (hit(0) && i >= 0) L[i].click(); if (hit(1) || hit(9)) this.onKey?.('Escape'); return;
    }
    for (const [i, k] of [[0, 'KeyE'], [1, 'KeyF'], [2, 'KeyQ'], [3, 'KeyC'], [4, 'KeyR'], [5, 'KeyR'], [8, 'KeyB'], [12, 'KeyM'], [9, 'Escape']]) if (hit(i)) this.onKey?.(k);
  }
  read() {
    if (!this.enabled) return { steer: 0, drive: 0, brake: 1, walkX: 0, walkY: 0, run: false }; const K = this.keys, a = (...k) => (k.some((c) => K.has(c)) ? 1 : 0), x = a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft'), y = a('KeyW', 'ArrowUp') - a('KeyS', 'ArrowDown'); const dz = (v) => (Math.abs(v) < 0.08 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.08) / 0.92, 1.35));
    const G = this.pad || { x: 0, y: 0, gas: 0, rev: 0 };
    return { steer: clamp(-x - dz(this.stick.x) - dz(G.x), -1, 1), drive: clamp(y + this.gas - this.rev + G.gas - G.rev, -1, 1), brake: a('Space'), walkX: clamp(x + this.stick.x + G.x, -1, 1), walkY: clamp(y + this.stick.y + G.y, -1, 1), run: a('ShiftLeft', 'ShiftRight') > 0 || G.gas > 0.4 || Math.hypot(this.stick.x, this.stick.y) > 0.95 };
  }
}
