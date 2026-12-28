// Echte Mehrfinger-Berührungen (über das Browser-Protokoll) auf der laufenden Seite: lenken und Gas geben zugleich.
import { serve, launch, checker } from './lib.mjs';
const srv = await serve(), T = checker('touch'), { browser, ctx, page, errors } = await launch(srv.url, { w: 844, h: 390, touch: true });
await page.evaluate(() => { window.__hold = false; }); await page.waitForTimeout(300); await page.tap('.slot button'); await page.waitForFunction(() => __ack.game.running, null, { timeout: 15000 }); await page.waitForTimeout(900);
const start = await page.evaluate(() => { window.__hold = true; const g = __ack.game; g.enter(g.vehicles[0]); const w = g.player.vehicle; w.x = 0; w.z = 20; w.yaw = 0; __ack.advance(0.2); __ack.draw(0.016); return { yaw: w.yaw, z: w.z }; });
const mid = (s) => page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }, s), S = await mid('#stick'), G = await mid('#gas'), cdp = await ctx.newCDPSession(page);
T.ok(G.w >= 60 && G.h >= 60, `Gas-Knopf ist groß genug (${Math.round(G.w)}×${Math.round(G.h)} px)`);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), st = { x: S.x, y: S.y, id: 1 }, ga = { x: G.x, y: G.y, id: 2 };
await touch('touchStart', [st]); await touch('touchStart', [st, ga]); await touch('touchMove', [{ ...st, x: S.x - S.w * 0.3 }, ga]);
const mitte = await page.evaluate(() => { const i = __ack.game.input.read(); __ack.advance(1.6); const v = __ack.game.player.vehicle; return { i, v: v.v, yaw: v.yaw }; });
T.ok(mitte.i.steer > 0.4 && mitte.i.drive === 1, `zwei Finger zugleich erkannt (Lenkung ${mitte.i.steer.toFixed(2)}, Gas ${mitte.i.drive})`); T.ok(mitte.v > 0.8 && Math.abs(mitte.yaw - start.yaw) > 0.1, 'Traktor fährt eine Kurve');
await touch('touchEnd', [ga]);
const nur = await page.evaluate(() => __ack.game.input.read()); T.ok(nur.drive === 0 && nur.steer > 0.4, 'Gas losgelassen, Lenkung bleibt'); await touch('touchEnd', []);
const aus = await page.evaluate(() => __ack.game.input.read()); T.ok(aus.drive === 0 && aus.steer === 0, 'alles losgelassen');
const n = T.end(errors); await browser.close(); srv.close(); process.exit(n ? 1 : 0);
