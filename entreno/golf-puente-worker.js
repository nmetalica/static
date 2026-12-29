/* Puente entre «Mi swing» y GolfKit, para Cloudflare Workers (plan gratuito).
   Hace falta porque: la clave de GolfKit no puede ir en una web pública (sus condiciones piden
   guardarla en un servidor) y el almacén de vídeos de GolfKit no admite subidas desde el navegador.

   Variables secretas del Worker (Settings → Variables and Secrets):
     GOLFKIT_API_KEY  tu clave de GolfKit (gk_live_…)
     APP_PIN          una contraseña tuya de 12 caracteres o más (la escribes también en la app)
     ALLOWED_ORIGIN   opcional; por defecto https://nmetalica.github.io

   No guarda nada: ni vídeos ni resultados.
   Rutas: /upload (análisis del swing), /tracer (trazador de la bola) y las herramientas de TOOLS. */
const API = 'https://api.golfkit.dev/v1/tools/';
const TOOLS = ['get_balance', 'get_swing_status', 'get_swing_score', 'get_swing_findings', 'get_swing_coaching', 'get_swing_frames', 'get_shot_tracer', 'delete_swing_analysis'];
const TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const MAX = 60 * 1024 * 1024;

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || 'https://nmetalica.github.io',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-App-Pin',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const out = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    const fail = (status, code, message) => out(status, { error: { code, message } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return fail(405, 'method', 'Solo POST.');
    if (!env.GOLFKIT_API_KEY || !env.APP_PIN || env.APP_PIN.length < 12) return fail(500, 'config', 'Al puente le falta GOLFKIT_API_KEY o un APP_PIN de 12 caracteres o más.');
    if (!(await same(request.headers.get('X-App-Pin') || '', env.APP_PIN))) return fail(401, 'pin', 'PIN incorrecto.');

    const call = async (tool, args) => {
      const r = await fetch(API + tool, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': env.GOLFKIT_API_KEY }, body: JSON.stringify(args) });
      return { status: r.status, body: await r.json().catch(() => ({ error: { code: 'upstream', message: 'Respuesta no válida de GolfKit.' } })) };
    };

    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/+|\/+$/g, '');

    if (path === 'upload' || path === 'tracer') {
      const type = (request.headers.get('Content-Type') || '').split(';')[0].trim();
      if (!TYPES.includes(type)) return fail(415, 'type', 'El vídeo tiene que ser MP4, MOV o WebM.');
      if (+(request.headers.get('Content-Length') || 0) > MAX) return fail(413, 'size', 'El vídeo pasa de 60 MB: graba un solo swing.');
      const video = await request.arrayBuffer();
      if (!video.byteLength || video.byteLength > MAX) return fail(413, 'size', 'El vídeo está vacío o pasa de 60 MB.');
      const args = { contentType: type, sizeBytes: video.byteLength };
      if (path === 'upload') {
        const club = url.searchParams.get('club'), view = url.searchParams.get('view'), hand = url.searchParams.get('handedness');
        if (club) args.club = club.slice(0, 40);
        if (view === 'face_on' || view === 'down_the_line') args.view = view;
        if (hand === 'right' || hand === 'left') args.handedness = hand;
      }
      const start = await call(path === 'upload' ? 'start_swing_analysis' : 'start_shot_tracer', args);
      const data = start.body.data || start.body;
      if (start.status >= 300 || !data.upload) return out(start.status >= 300 ? start.status : 502, start.body);
      const up = await fetch(data.upload.url, { method: data.upload.method || 'PUT', headers: data.upload.headers, body: video });
      if (!up.ok) {
        await call('delete_swing_analysis', { jobId: data.jobId });
        return fail(502, 'upload', 'No se pudo subir el vídeo a GolfKit (' + up.status + ').');
      }
      return out(200, { data: { jobId: data.jobId, analysisPriceMicros: data.analysisPriceMicros } });
    }

    if (!TOOLS.includes(path)) return fail(404, 'not_found', 'Ruta desconocida.');
    const text = await request.text();
    if (text.length > 2000) return fail(413, 'size', 'Petición demasiado grande.');
    let args = {};
    try { args = text ? JSON.parse(text) : {}; } catch (e) { return fail(400, 'json', 'JSON no válido.'); }
    const r = await call(path, args);
    return out(r.status, r.body);
  }
};

// Comparación que no revela por el tiempo cuántos caracteres se han acertado.
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
