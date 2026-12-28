// Statische Dateien liefert Cloudflare direkt aus. Der Worker sieht nur Pfade, zu denen es keine Datei gibt.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return Response.json({ ok: true, game: 'Ackerglück' });
    const wantsPage = request.method === 'GET' && (request.headers.get('accept') || '').includes('text/html');
    if (wantsPage) return Response.redirect(new URL('/', url).toString(), 302);
    return env.ASSETS.fetch(request);
  },
};
