// Controller: ein nachgeahmtes Gerät startet das Spiel, steigt ein, fährt und öffnet das Hofbuch.
import { serve, launch, checker } from './lib.mjs';
const T = checker('controller'), srv = await serve(), { browser, page, errors } = await launch(srv.url, { q: 'low' });
const ev = (f, a) => page.evaluate(f, a), wait = (f) => page.waitForFunction(f, null, { timeout: 15000 }).then(() => true, () => false);
const press = async (i, v = 1, ms = 250) => { await ev(([i, v]) => { window.__pad.buttons[i] = { pressed: v > 0, value: v }; }, [i, v]); await page.waitForTimeout(ms); };
const tap = async (i) => { await press(i, 1); await press(i, 0); };
try {
  await ev(() => { window.__hold = false; window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.__pad]; });
  await tap(13); await tap(0); T.ok(await wait(() => __ack.game.running), 'Steuerkreuz und A starten das Spiel');
  await page.waitForTimeout(600);
  await ev(() => { const g = __ack.game, v = g.vehicles[0]; if (!g.player.vehicle) { g.player.x = v.x + 2.2; g.player.z = v.z; } }); await page.waitForTimeout(500);
  if (!(await ev(() => !!__ack.game.player.vehicle))) await tap(0); T.ok(await wait(() => !!__ack.game.player.vehicle), 'A steigt ein');
  const a = await ev(() => { const v = __ack.game.player.vehicle; return [v.x, v.z, v.yaw]; }); await ev(() => { window.__pad.axes[0] = 0.8; }); await ev((a) => { window.__a = a; }, a); await press(7, 1); await page.waitForFunction(() => { const v = __ack.game.player.vehicle; return Math.hypot(v.x - __a[0], v.z - __a[1]) > 1.2; }, null, { timeout: 40000 }).catch(() => 0); await press(7, 0); await ev(() => { window.__pad.axes[0] = 0; });
  const b = await ev(() => { const v = __ack.game.player.vehicle; return [v.x, v.z, v.yaw]; }); T.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && b[2] < a[2] - 0.05, `RT gibt Gas, der Stick lenkt nach rechts (${JSON.stringify([a, b])})`);
  await tap(8); T.ok(await wait(() => __ack.ui.open), 'Back öffnet das Hofbuch'); await tap(1); T.ok(await wait(() => !__ack.ui.open), 'B schließt es');
} catch (e) { T.ok(false, 'Abbruch: ' + e.message); }
const n = T.end(errors); await browser.close(); srv.close(); process.exit(n ? 1 : 0);
