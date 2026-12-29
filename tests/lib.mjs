// Gemeinsame Testhilfen: startet einen kleinen Dateiserver und Chromium, liefert einen Autopiloten,
// der nur über echte Eingabe-Ereignisse (Tasten bzw. Joystick und Pedale) fährt.
import http from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../public'), MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export const OUT = path.resolve(import.meta.dirname, 'out'); await mkdir(OUT, { recursive: true });
export async function serve() { if (process.env.URL) return { url: process.env.URL, close() {} }; const s = http.createServer(async (q, r) => { const p = new URL(q.url, 'http://x').pathname, f = path.join(root, p === '/' ? 'index.html' : p); try { if (!f.startsWith(root)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise((r) => s.listen(0, r)); return { url: `http://localhost:${s.address().port}/`, close: () => s.close() }; }
export async function launch(url, { w = 1280, h = 720, touch = false, q = 'low' } = {}) {
  let pw; for (const base of [import.meta.url, '/']) try { pw = createRequire(base)('playwright'); break; } catch { /* weiter */ } if (!pw) throw new Error('Playwright fehlt: npm i -D playwright');
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), page = await ctx.newPage(), errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) errors.push(m.text().slice(0, 600)); }); page.on('pageerror', (e) => errors.push(String(e.stack)));
  await page.goto(`${url}?debug&fixed&q=${q}`); await page.waitForFunction(() => window.__ack, null, { timeout: 60000 }); await page.evaluate(PILOT); return { browser, ctx, page, errors };
}
export function PILOT() {
  const a = __ack, g = a.game, touch = matchMedia('(pointer: coarse)').matches, held = new Set(); window.__hold = true;
  const K = (c, on) => { if (on === held.has(c)) return; on ? held.add(c) : held.delete(c); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); };
  const el = (s) => document.querySelector(s), pe = (e, t, x, y, id) => e.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); let stick = false;
  const P = (window.pilot = {
    ctl(steer, drive) { // steer: + links; drive: -1..1
      if (touch) { const s = el('#stick'), b = s.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (!stick) { pe(s, 'pointerdown', cx, cy, 71); stick = true; } pe(s, 'pointermove', cx - steer * b.width * 0.36, cy, 71); for (const [q, on, id] of [['#gas', drive > 0, 72], ['#rev', drive < 0, 73]]) { const e = el(q); if (on !== held.has(q)) { on ? held.add(q) : held.delete(q); pe(e, on ? 'pointerdown' : 'pointerup', 0, 0, id); } } }
      else { K('KeyA', steer > 0.12); K('KeyD', steer < -0.12); K('KeyW', drive > 0); K('KeyS', drive < 0); }
    },
    stop() { P.ctl(0, 0); for (let i = 0; i < 80 && Math.abs(g.player.vehicle?.v || 0) > 0.05; i++) { const v = g.player.vehicle.v; if (Math.abs(v) > 0.6) P.ctl(0, -Math.sign(v)); else P.ctl(0, 0); a.advance(0.05); } P.ctl(0, 0); if (touch && stick) { pe(el('#stick'), 'pointerup', 0, 0, 71); stick = false; } a.advance(0.4); },
    // verfolgt einen Punkt; opts: rev, tol, vmax, line (Bahnstart für genaues Spurhalten)
    go(x, z, o = {}) {
      const tol = o.tol ?? 1.6; let t = 0; while (t < (o.max || 60)) { const V = g.player.vehicle, d = Math.hypot(x - V.x, z - V.z); if (d < tol) return true; let tx = x, tz = z; if (o.line) { const [ax, az] = o.line, L = Math.hypot(x - ax, z - az), ux = (x - ax) / L, uz = (z - az) / L, s = (V.x - ax) * ux + (V.z - az) * uz; if (s > L - 0.4) return true; const q = Math.min(L + 4, Math.max(0, s) + 3.4); tx = ax + ux * q; tz = az + uz * q; }
        let want = Math.atan2(tx - V.x, tz - V.z) + (o.rev ? Math.PI : 0), e = want - V.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const st = Math.max(-1, Math.min(1, e * 2.4)) * (o.rev ? -1 : 1), lim = Math.abs(e) > 0.5 ? 2.6 : o.vmax || 6, sp = Math.abs(V.v); P.ctl(st, sp > lim + 1.5 ? (o.rev ? 1 : -1) : sp < lim ? (o.rev ? -1 : 1) : 0); a.advance(0.05); t += 0.05; } return false;
    },
    path(pts, o) { return pts.every((p) => P.go(p[0], p[1], o)); },
    // bearbeitet ein Feld in Bahnen entlang z
    lanes(i, w, done, o = {}) { const f = g.fields[i], n = Math.ceil((f.w - 0.4) / w), st = f.w / n, half = Math.ceil(n / 2), ord = []; for (let k = 0; k < half; k++) { ord.push(k); if (k + half < n) ord.push(k + half); } let dir = 1; for (const k of ord) { const x = f.x0 + (k + 0.5) * st, A = dir > 0 ? f.z0 - 4.5 : f.z1 + 5, B = dir > 0 ? f.z1 + 5 : f.z0 - 3.5; P.go(x, A - dir * 3.5, { tol: 3, vmax: 4 }); P.go(x, B, { line: [x, A], vmax: o.v || 5 }); if (done()) break; dir = -dir; } P.stop(); return done(); },
    walk(x, z, max = 60) { const Pp = g.player; let t = 0; while (t < max) { const d = Math.hypot(x - Pp.x, z - Pp.z); if (d < 0.9) break; const ang = Math.atan2(x - Pp.x, z - Pp.z) - (g.cam.yaw + g.cam.off), fx = -Math.sin(ang), fy = Math.cos(ang); if (touch) { const s = el('#stick'), b = s.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (!stick) { pe(s, 'pointerdown', cx, cy, 71); stick = true; } pe(s, 'pointermove', cx + fx * b.width * 0.36, cy - fy * b.width * 0.36, 71); } else { K('KeyW', fy > 0.38); K('KeyS', fy < -0.38); K('KeyD', fx > 0.38); K('KeyA', fx < -0.38); } a.advance(0.05); t += 0.05; } for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) K(c, false); if (stick) { pe(el('#stick'), 'pointerup', 0, 0, 71); stick = false; } a.advance(0.3); return Math.hypot(x - Pp.x, z - Pp.z); },
    settle(n = 26) { for (let i = 0; i < n; i++) g.cam.update(0.06, g.player); for (let i = 0; i < 6; i++) a.draw(0.016); },
  });
}
export function checker(name) { let ok = 0; const bad = []; return { ok(c, t) { if (c) { ok++; console.log(`  ✓ [${name}] ${t}`); } else { bad.push(t); console.log(`  ✗ [${name}] ${t}`); } }, end(errors) { this.ok(errors.length === 0, 'keine Fehler in der Konsole' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : '')); console.log(`${name}: ${ok} bestanden, ${bad.length} fehlgeschlagen`); return bad.length; } }; }
