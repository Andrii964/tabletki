/* Проксі до Gemini для прототипу Tabletki.
   Ключ лежить у змінній середовища GEMINI_KEY на боці Cloudflare,
   у браузер не потрапляє і в коді сайту його немає. */

const ALLOWED = [
  'https://tabletki.pages.dev',          // ← новий домен, виправити на свій
  'https://andrii964.github.io',         // старий, хай теж працює
  'http://localhost:8000'                // локальна перевірка
];

const MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite'];

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = ALLOWED.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': allowed ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return new Response('only POST', { status: 405, headers: cors });
    if (!allowed) return new Response('origin not allowed', { status: 403, headers: cors });

    const model = new URL(req.url).pathname.replace(/^\//, '');
    if (!MODELS.includes(model)) return new Response('unknown model', { status: 404, headers: cors });

    const body = await req.text();
    if (body.length > 8000) return new Response('body too large', { status: 413, headers: cors });

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body }
    );

    return new Response(r.body, {
      status: r.status,
      headers: Object.assign({ 'Content-Type': 'application/json' }, cors)
    });
  }
};
