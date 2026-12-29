/* Mi swing: grabar, revisar a cámara lenta, medir la distancia (trazador de bola de GolfKit, dibujado con
   golf-trazador.js) y analizar el swing con GolfKit a través del puente (golf-puente-worker.js).
   Los vídeos se quedan en IndexedDB de este móvil. El puente, el PIN y los resultados NO entran en las
   copias de seguridad; los resultados se borran solos a los 6 meses (condiciones de GolfKit, 5.7). */
(function () {
  'use strict';
  var $ = EN.$, $$ = EN.$$, esc = EN.esc, fmt = EN.fmt, G = window.GOLF, toast = G.toast;
  var MAXB = 60 * 1024 * 1024, KEEP = 180 * 86400000, SUBMIT_MS = 15 * 60000;
  var VIEW = { face_on: 'De frente', down_the_line: 'Desde atrás' };

  $('#pn-swing').innerHTML =
    '<section class="card" aria-labelledby="h-gr"><h2 id="h-gr">Grabar un swing</h2>' +
    '<div class="fgrid"><label class="fld"><span>Palo</span><select id="v-club"></select></label>' +
    '<label class="fld"><span>Cámara</span><select id="v-view"><option value="face_on">De frente</option><option value="down_the_line">Desde atrás</option></select></label>' +
    '<label class="fld"><span>Cuenta atrás</span><select id="v-wait"><option value="3">3 s</option><option value="6" selected>6 s</option><option value="10">10 s</option></select></label>' +
    '<label class="fld"><span>Duración</span><select id="v-len"><option value="6">6 s</option><option value="8" selected>8 s</option><option value="12">12 s</option></select></label></div>' +
    '<p class="sub" id="v-tip"></p>' +
    '<div class="stage" id="cam" hidden><video id="cam-v" playsinline muted autoplay></video><svg class="guide" id="guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><div class="count" id="count"></div><span class="rec" id="recb" hidden>● Grabando</span></div>' +
    '<div class="row"><button type="button" class="btn pri grow" id="cam-open">Abrir cámara</button><button type="button" class="btn pri grow" id="cam-rec" hidden>Grabar</button><button type="button" class="btn" id="cam-flip" hidden>Girar</button><button type="button" class="btn" id="cam-close" hidden>Cerrar</button></div>' +
    '<label class="btn" for="v-file">Elegir un vídeo del móvil</label><input type="file" id="v-file" accept="video/*" hidden>' +
    '<p class="sub">Un solo swing por vídeo, cuerpo entero y palo a la vista, móvil quieto (trípode o apoyado). Se guarda solo en este móvil.</p></section>' +

    '<section class="card" id="viewer" hidden aria-labelledby="h-vi"><h2 id="h-vi">Revisar</h2><p class="sub" id="vi-meta"></p>' +
    '<div class="stage"><div class="fit"><video id="vi" playsinline muted preload="auto"></video><canvas id="trace"></canvas><canvas id="ink"></canvas></div></div>' +
    '<input type="range" class="vrange" id="vi-seek" min="0" max="1000" value="0" aria-label="Momento del vídeo">' +
    '<div class="tri"><button type="button" class="btn" id="vi-back">◀ fotograma</button><button type="button" class="btn pri" id="vi-play">Reproducir</button><button type="button" class="btn" id="vi-fwd">fotograma ▶</button></div>' +
    '<div class="chips" id="vi-speed" role="group" aria-label="Velocidad"></div>' +
    '<div class="row"><button type="button" class="btn sm grow" id="vi-draw" aria-pressed="false">Dibujar líneas</button><button type="button" class="btn sm grow" id="vi-clear">Borrar líneas</button></div>' +
    '<details class="fold"><summary>Revísalo tú (gratis)</summary><div id="self"></div></details>' +
    '<div class="row"><button type="button" class="btn grow" id="vi-share">Guardar o compartir</button><button type="button" class="btn danger" id="vi-del">Borrar vídeo</button></div>' +
    '<button type="button" class="btn pri" id="vi-trace"></button>' +
    '<p class="sub">Para medir la distancia: al aire libre y grabado desde atrás, viendo salir la bola.</p>' +
    '<div id="trace-box" class="pane" aria-live="polite"></div>' +
    '<button type="button" class="btn ok" id="vi-analyze">Analizar el swing con GolfKit</button></section>' +

    '<section class="card" id="job" hidden aria-labelledby="h-jo"><h2 id="h-jo">Análisis</h2><div id="job-body" class="pane" aria-live="polite"></div></section>' +

    '<section class="card" aria-labelledby="h-mv"><h2 id="h-mv">Mis vídeos</h2><ul class="list" id="vids"></ul></section>' +
    '<section class="card" aria-labelledby="h-an"><h2 id="h-an">Mis análisis</h2><ul class="list" id="anas"></ul></section>' +

    '<section class="card" aria-labelledby="h-gk"><h2 id="h-gk">Conectar con GolfKit</h2>' +
    '<p class="sub">Tu clave de GolfKit no se escribe aquí: se guarda en un puente privado tuyo en Cloudflare (gratis). Solo hay que montarlo una vez. De tu saldo GolfKit, medir un golpe gasta unos $0,01 y analizar el swing unos $0,06 hasta el 10 de enero de 2027; desde el 11, unos $0,10 y $0,51.</p>' +
    '<label class="fld"><span>Dirección del puente</span><input id="gk-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://….workers.dev"></label>' +
    '<label class="fld"><span>PIN del puente (APP_PIN)</span><input id="gk-pin" type="password" autocomplete="current-password"></label>' +
    '<div class="row"><button type="button" class="btn pri grow" id="gk-test">Guardar y probar</button></div><p id="gk-st" class="sub" role="status"></p>' +
    '<details class="fold"><summary>Cómo montar el puente (5 minutos)</summary><div><ol class="steps">' +
    '<li>Entra en <a href="https://dash.cloudflare.com" target="_blank" rel="noopener">dash.cloudflare.com</a> (cuenta gratuita).</li>' +
    '<li><b>Workers &amp; Pages → Create → Worker</b>, ponle un nombre (por ejemplo <code class="k">puente-golf</code>) y pulsa <b>Deploy</b>.</li>' +
    '<li><b>Edit code</b>: borra todo, pega el código del puente y pulsa <b>Deploy</b>.</li>' +
    '<li><b>Settings → Variables and Secrets</b>: añade como <b>Secret</b> <code class="k">GOLFKIT_API_KEY</code> (tu clave) y <code class="k">APP_PIN</code> (una contraseña tuya de 12 caracteres o más). Guarda y despliega.</li>' +
    '<li>Copia la dirección <code class="k">…workers.dev</code> aquí arriba, con el mismo PIN.</li></ol>' +
    '<button type="button" class="btn sm" id="gk-copy">Copiar código del puente</button> <a href="golf-puente-worker.js" target="_blank" rel="noopener">Verlo</a></div></details></section>';

  /* =============== almacén de vídeos =============== */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      if (!window.indexedDB) { no(new Error('Este navegador no puede guardar vídeos.')); return; }
      var r = indexedDB.open('golf-videos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('v', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction('v', mode), res = fn(t.objectStore('v'));
        t.oncomplete = function () { ok(res ? res.result : undefined); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  var vids = {
    all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
    put: function (r) { return tx('readwrite', function (s) { return s.put(r); }); },
    del: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); }
  };
  function when(ts) { return new Date(ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  /* =============== opciones =============== */
  function paintClubs() {
    var sel = $('#v-club'), cur = sel.value || 'i7';
    sel.innerHTML = G.bag().map(function (c) { return '<option value="' + c[0] + '">' + esc(c[1]) + '</option>'; }).join('');
    sel.value = cur; if (!sel.value && sel.options.length) sel.selectedIndex = 0;
  }
  function paintGuide() {
    var face = $('#v-view').value === 'face_on';
    $('#v-tip').textContent = face
      ? 'De frente: móvil a la altura de las manos, delante de ti, a unos 3 m y perpendicular a la línea de tiro.'
      : 'Desde atrás: móvil detrás de ti, en la línea de tus manos hacia el objetivo, a la altura de las manos y a unos 3 m.';
    var s = 'stroke="#ffd166" stroke-width="2" vector-effect="non-scaling-stroke" fill="none" stroke-dasharray="6 6"';
    $('#guide').innerHTML = '<line x1="0" y1="88" x2="100" y2="88" ' + s + '/>' + (face
      ? '<line x1="50" y1="8" x2="50" y2="88" ' + s + '/><rect x="18" y="8" width="64" height="86" ' + s + '/>'
      : '<line x1="30" y1="88" x2="72" y2="28" ' + s + '/><rect x="18" y="8" width="64" height="86" ' + s + '/>');
  }
  $('#v-view').addEventListener('change', paintGuide);

  /* =============== cámara =============== */
  var cam = { stream: null, facing: 'environment', rec: null, timer: null, busy: false };
  function camUi(on) { $('#cam').hidden = !on; $('#cam-open').hidden = on; $('#cam-rec').hidden = $('#cam-flip').hidden = $('#cam-close').hidden = !on; }
  function openCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Aquí no se puede grabar: usa «Elegir un vídeo»'); return; }
    stopCam(); camUi(true);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: cam.facing }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60 } }, audio: false }).then(function (s) {
      if ($('#cam').hidden) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      cam.stream = s; var v = $('#cam-v'); v.srcObject = s; v.style.transform = cam.facing === 'user' ? 'scaleX(-1)' : ''; EN.lock();
    }, function () { camUi(false); toast('No hay acceso a la cámara: revisa el permiso'); });
  }
  function stopCam() {
    clearInterval(cam.timer); cam.busy = false;
    if (cam.rec && cam.rec.state !== 'inactive') { cam.rec.onstop = null; cam.rec.stop(); }
    cam.rec = null;
    if (cam.stream) cam.stream.getTracks().forEach(function (t) { t.stop(); });
    cam.stream = null; $('#count').textContent = ''; $('#recb').hidden = true; $('#cam-rec').textContent = 'Grabar'; EN.unlock();
  }
  $('#cam-open').addEventListener('click', openCam);
  $('#cam-close').addEventListener('click', function () { stopCam(); camUi(false); });
  $('#cam-flip').addEventListener('click', function () { cam.facing = cam.facing === 'user' ? 'environment' : 'user'; openCam(); });
  function mime() {
    var t = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < t.length; i++) if (MediaRecorder.isTypeSupported(t[i])) return t[i];
    return '';
  }
  $('#cam-rec').addEventListener('click', function () {
    if (cam.busy) { openCam(); return; }        // «Cancelar»
    if (!cam.stream) return;
    EN.audio(); cam.busy = true; this.textContent = 'Cancelar';
    var left = +$('#v-wait').value; $('#count').textContent = left;
    cam.timer = setInterval(function () {
      left--;
      if (left > 0) { $('#count').textContent = left; if (left <= 3) EN.tone(660, .12); return; }
      clearInterval(cam.timer); $('#count').textContent = ''; record(+$('#v-len').value);
    }, 1000);
  });
  function record(secs) {
    var type = mime(), parts = [], opts = { videoBitsPerSecond: 8000000 };
    if (type) opts.mimeType = type;
    try { cam.rec = new MediaRecorder(cam.stream, opts); } catch (e) { toast('No se pudo grabar'); openCam(); return; }
    cam.rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    cam.rec.onstop = function () {
      var t = (cam.rec.mimeType || type || 'video/webm').split(';')[0];
      var blob = new Blob(parts, { type: t });
      EN.tone(880, .25); EN.buzz([200, 100, 200]); stopCam(); camUi(false); keep(blob);
    };
    EN.tone(1175, .3); $('#recb').hidden = false; cam.rec.start();
    var left = secs;
    cam.timer = setInterval(function () { if (--left <= 0) { clearInterval(cam.timer); if (cam.rec && cam.rec.state !== 'inactive') cam.rec.stop(); } }, 1000);
  }
  $('#v-file').addEventListener('change', function () {
    var f = this.files && this.files[0]; this.value = '';
    if (!f) return;
    keep(f);
  });
  function keep(blob) {
    if (!blob.size) { toast('El vídeo ha salido vacío'); return; }
    var rec = { id: G.uid(), ts: Date.now(), club: $('#v-club').value, view: $('#v-view').value, type: (blob.type || 'video/mp4').split(';')[0], blob: blob, lines: [] };
    vids.put(rec).then(function () { EN.persist(); paintVids(); openViewer(rec); toast('Vídeo guardado'); },
      function () { openViewer(rec); toast('No hay sitio para guardarlo: analízalo o compártelo ahora'); });
  }

  /* =============== lista =============== */
  function paintVids() {
    vids.all().then(function (all) {
      all.forEach(expire);
      all.sort(function (a, b) { return b.ts - a.ts; });
      $('#vids').innerHTML = all.length ? all.map(function (v) {
        return '<li><span><b>' + esc(G.clubName(v.club)) + ' · ' + (VIEW[v.view] || '') + '</b><small>' + when(v.ts) + ' · ' + fmt(v.blob.size / 1048576) + ' MB</small></span><button type="button" class="btn sm" data-open="' + esc(v.id) + '">Ver</button></li>';
      }).join('') : '<li><span class="sub">Aún no has grabado nada.</span></li>';
      $$('#vids [data-open]').forEach(function (b) { b.addEventListener('click', function () { openViewer(all.filter(function (v) { return v.id === b.dataset.open; })[0]); }); });
    }, function (e) { $('#vids').innerHTML = '<li><span class="sub">' + esc(e && e.message || 'No se pueden leer los vídeos.') + '</span></li>'; });
  }

  /* =============== visor =============== */
  var cur = null, url = null, speed = .25, drawing = false, start = null, live = null;
  var vi = $('#vi'), ink = $('#ink');
  var SELF = {
    face_on: ['En la postura, el peso repartido y la cabeza centrada', 'Arriba, el peso algo cargado en la pierna de atrás sin balancear la cadera', 'En el impacto, las manos por delante de la bola y la cadera abierta', 'La cabeza se queda detrás de la bola', 'Terminas equilibrado con el peso en el pie delantero'],
    down_the_line: ['La cara y los pies apuntan paralelos al objetivo', 'La distancia de la cadera a la línea de atrás se mantiene (no te acercas a la bola)', 'Arriba, el palo no cruza mucho la línea del objetivo', 'En la bajada, el palo no se va por fuera (por encima del plano)', 'El ángulo de la espalda se mantiene hasta el impacto']
  };
  function openViewer(v) {
    if (!v) return;
    stopTrace(); cur = v; if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(v.blob); vi.src = url; vi.load(); vi.playbackRate = speed;
    $('#viewer').hidden = false; $('#vi-play').textContent = 'Reproducir'; $('#vi-seek').value = 0;
    $('#vi-meta').textContent = G.clubName(v.club) + ' · ' + (VIEW[v.view] || '') + ' · ' + when(v.ts);
    $('#self').innerHTML = (SELF[v.view] || []).map(function (t, i) { return '<label class="chk"><input type="checkbox" id="s' + i + '"><span>' + esc(t) + '</span></label>'; }).join('');
    paintSpeed(); setDraw(false); showTrace(v); $('#viewer').scrollIntoView({ block: 'start' });
  }
  function paintSpeed() {
    $('#vi-speed').innerHTML = [[1, 'Normal'], [.5, '½'], [.25, '¼'], [.125, '⅛']].map(function (s) { return '<button type="button" class="chip" data-s="' + s[0] + '" aria-pressed="' + (speed === s[0]) + '">' + s[1] + '</button>'; }).join('');
    $$('#vi-speed .chip').forEach(function (b) { b.addEventListener('click', function () { speed = +b.dataset.s; vi.playbackRate = speed; paintSpeed(); }); });
  }
  function duration() { return isFinite(vi.duration) && vi.duration > 0 ? vi.duration : 0; }
  vi.addEventListener('loadedmetadata', function () {
    vi.playbackRate = speed;
    if (!isFinite(vi.duration)) {              // los WebM grabados no dicen cuánto duran hasta saltar al final
      vi.addEventListener('durationchange', function once() { if (isFinite(vi.duration)) { vi.removeEventListener('durationchange', once); vi.currentTime = 0; } });
      vi.currentTime = 1e7;
    }
  });
  vi.addEventListener('loadeddata', sizeInk);
  vi.addEventListener('timeupdate', function () { if (duration()) $('#vi-seek').value = Math.round(vi.currentTime / duration() * 1000); });
  vi.addEventListener('ended', function () { $('#vi-play').textContent = 'Reproducir'; });
  vi.addEventListener('pause', function () { $('#vi-play').textContent = 'Reproducir'; });
  vi.addEventListener('play', function () { $('#vi-play').textContent = 'Pausa'; });
  $('#vi-play').addEventListener('click', function () { if (vi.paused) { vi.playbackRate = speed; vi.play(); } else vi.pause(); });
  $('#vi-seek').addEventListener('input', function () { vi.pause(); if (duration()) vi.currentTime = this.value / 1000 * duration(); });
  function step(d) { vi.pause(); vi.currentTime = Math.max(0, Math.min(duration() || 60, vi.currentTime + d / 30)); }
  $('#vi-back').addEventListener('click', function () { step(-1); });
  $('#vi-fwd').addEventListener('click', function () { step(1); });

  function sizeInk() {
    var r = window.devicePixelRatio || 1;
    ink.width = Math.round(ink.clientWidth * r); ink.height = Math.round(ink.clientHeight * r); paintInk();
  }
  function paintInk() {
    var c = ink.getContext('2d'); c.clearRect(0, 0, ink.width, ink.height);
    c.strokeStyle = '#ffd166'; c.lineWidth = 3 * (window.devicePixelRatio || 1); c.lineCap = 'round';
    ((cur && cur.lines) || []).concat(live ? [live] : []).forEach(function (l) { c.beginPath(); c.moveTo(l[0] * ink.width, l[1] * ink.height); c.lineTo(l[2] * ink.width, l[3] * ink.height); c.stroke(); });
  }
  function setDraw(on) { drawing = on; ink.classList.toggle('draw', on); $('#vi-draw').setAttribute('aria-pressed', on); $('#vi-draw').textContent = on ? 'Dejar de dibujar' : 'Dibujar líneas'; }
  function at(e) { var b = ink.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; }
  ink.addEventListener('pointerdown', function (e) { if (!drawing) return; e.preventDefault(); vi.pause(); try { ink.setPointerCapture(e.pointerId); } catch (x) {} start = at(e); });
  ink.addEventListener('pointermove', function (e) { if (!start) return; var p = at(e); live = [start[0], start[1], p[0], p[1]]; paintInk(); });
  function endLine() { if (live && cur) { (cur.lines = cur.lines || []).push(live); vids.put(cur).catch(function () {}); } start = live = null; paintInk(); }
  ink.addEventListener('pointerup', endLine); ink.addEventListener('pointercancel', endLine);
  $('#vi-draw').addEventListener('click', function () { sizeInk(); setDraw(!drawing); });
  $('#vi-clear').addEventListener('click', function () { if (cur) { cur.lines = []; vids.put(cur).catch(function () {}); paintInk(); } });
  window.addEventListener('resize', function () { if (!$('#viewer').hidden) sizeInk(); });

  function ext(t) { return t === 'video/webm' ? 'webm' : t === 'video/quicktime' ? 'mov' : 'mp4'; }
  $('#vi-share').addEventListener('click', function () {
    if (!cur) return;
    var name = 'swing-' + EN.today() + '-' + cur.club + '.' + ext(cur.type), file = null;
    try { file = new File([cur.blob], name, { type: cur.type }); } catch (e) {}
    function dl() { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== 'AbortError') dl(); });
    else dl();
  });
  $('#vi-del').addEventListener('click', function () {
    var b = this; if (!cur) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro?'; setTimeout(function () { delete b.dataset.sure; b.textContent = 'Borrar vídeo'; }, 3000); return; }
    delete b.dataset.sure; b.textContent = 'Borrar vídeo';
    stopTrace(); vids.del(cur.id).then(function () { vi.removeAttribute('src'); vi.load(); $('#viewer').hidden = true; cur = null; paintVids(); });
  });

  /* =============== puente con GolfKit =============== */
  var gk = EN.get('golfpuente', {}) || {};
  $('#gk-url').value = gk.url || ''; $('#gk-pin').value = gk.pin || '';
  function saveGk() { EN.set('golfpuente', gk); }
  function api(path, body, raw) {
    if (!gk.url || !gk.pin) return Promise.reject(new Error('Falta conectar con GolfKit (abajo, «Conectar con GolfKit»).'));
    var h = { 'X-App-Pin': gk.pin, 'Content-Type': raw ? raw : 'application/json' };
    return fetch(gk.url.replace(/\/+$/, '') + '/' + path, { method: 'POST', headers: h, body: raw ? body : JSON.stringify(body || {}) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || j.error) {
          var e = new Error((j.error && j.error.message) || 'Error ' + r.status); e.status = r.status; e.retry = j.error && j.error.retryAfterSeconds; throw e;
        }
        return j.data || j;
      });
    }, function () { throw new Error('No se puede llegar al puente: revisa la conexión y la dirección.'); });
  }
  function dollars(micros) { return '$' + (micros / 1000000).toFixed(2); }
  $('#gk-test').addEventListener('click', function () {
    var u = $('#gk-url').value.trim();
    if (u && !/^https:\/\//.test(u)) { $('#gk-st').textContent = 'La dirección tiene que empezar por https://'; return; }
    gk.url = u; gk.pin = $('#gk-pin').value; saveGk(); $('#gk-st').textContent = 'Probando…';
    api('get_balance').then(function (d) { $('#gk-st').textContent = 'Conectado. Saldo GolfKit: ' + dollars(d.balanceMicros) + '.'; }, function (e) { $('#gk-st').textContent = e.message; });
  });
  $('#gk-copy').addEventListener('click', function () {
    fetch('golf-puente-worker.js').then(function (r) { return r.text(); }).then(function (t) { return navigator.clipboard.writeText(t); }).then(function () { toast('Código copiado'); }, function () { toast('No se pudo copiar: ábrelo con «Verlo»'); });
  });

  /* =============== distancia: trazador de bola =============== */
  // El trazado de GolfKit solo se puede guardar 24 horas (condiciones, 5.1); lo que apuntas tú, sin límite.
  var DAY = 86400000, tracer = null;
  function tracePrice() { return Date.now() >= Date.UTC(2027, 0, 11) ? 100000 : 10000; }
  function stopTrace() { if (tracer) { tracer.destroy(); tracer = null; } }
  function expire(v) { if (v.trace && Date.now() - v.trace.ts >= DAY) { delete v.trace; vids.put(v).catch(function () {}); } }
  function estimate(t) { var d = t.drawing.labels && t.drawing.labels.distance; return d && typeof d.yards === 'number' ? d.yards * 0.9144 : null; }   // en metros
  function dist(m) { return G.show(m) + ' ' + G.cfg.unidad; }
  function traceBox(html) { $('#trace-box').innerHTML = html; }
  function showTrace(v) {
    stopTrace(); expire(v);
    $('#vi-trace').textContent = (v.trace ? 'Volver a medir' : 'Medir distancia') + ' con GolfKit (' + dollars(tracePrice()) + ')';
    if (!v.trace) {
      traceBox(v.jobT ? '<button type="button" class="btn" id="t-again">Consultar la medición pendiente (ya pagada)</button>' : '');
      if (v.jobT) $('#t-again').addEventListener('click', function () { if (!busy) fetchTrace(v); });
      return;
    }
    var m = estimate(v.trace), flag = v.trace.flag;
    if (window.GolfKitShotTracer) tracer = window.GolfKitShotTracer.attach(vi, $('#trace'), v.trace.drawing, { color: 'yellow', loop: false, units: G.cfg.unidad === 'yd' ? 'imperial' : 'metric', carryYards: flag ? flag * 1.0936133 : undefined });
    traceBox((m == null ? '<p class="note warn">GolfKit ha trazado la bola, pero no da distancia para este vídeo.</p>'
      : '<div class="score"><b>~' + esc(dist(m)) + '</b><span class="sub">Estimación de GolfKit · Data by Grassy. Dale a Reproducir para ver la trayectoria.</span></div>') +
      (flag ? '<p class="note ok">Apuntado: ' + esc(dist(flag)) + ' según las banderas.</p>'
        : '<label class="fld"><span>¿Dónde cayó según las banderas? (' + (G.cfg.unidad === 'yd' ? 'yardas' : 'metros') + ')</span><input id="flag" type="text" inputmode="numeric" autocomplete="off"></label>' +
          '<div class="fgrid"><label class="fld"><span>Dirección</span><select id="flag-dir"><option value="rec">Recta</option><option value="izq">Izquierda</option><option value="der">Derecha</option></select></label>' +
          '<label class="fld"><span>Contacto</span><select id="flag-cal"><option value="bien">Bueno</option><option value="reg">Regular</option><option value="mal">Malo</option></select></label></div>' +
          '<button type="button" class="btn" id="flag-save">Guardar en Mis distancias</button>') +
      '<div id="compare"></div>');
    if (!flag) $('#flag-save').addEventListener('click', function () {
      var n = EN.num($('#flag').value);
      if (n == null || n <= 0 || n > 450) { toast('Escribe la distancia que has visto'); return; }
      var real = Math.round(G.toM(n) * 10) / 10;
      G.addTiro({ palo: v.club, m: real, dir: $('#flag-dir').value, cal: $('#flag-cal').value, src: 'bandera' });
      v.trace.flag = real; vids.put(v).catch(function () {}); showTrace(v); toast('Golpe guardado');
    });
    paintCompare();
  }
  function paintCompare() {
    vids.all().then(function (all) {
      var rows = all.filter(function (v) { return v.trace && Date.now() - v.trace.ts < DAY && v.trace.flag && estimate(v.trace) != null; })
        .sort(function (a, b) { return b.trace.ts - a.trace.ts; });
      var box = $('#compare'); if (!box || !rows.length) return;
      box.innerHTML = '<p class="eyeb">Estimado frente a bandera (últimas 24 h)</p><div class="scroll"><table class="tb"><thead><tr><th>Palo</th><th>GolfKit</th><th>Bandera</th><th>Diferencia</th></tr></thead><tbody>' + rows.map(function (v) {
        var e = estimate(v.trace), d = G.show(e) - G.show(v.trace.flag);
        return '<tr><td>' + esc(G.clubName(v.club)) + '</td><td>' + G.show(e) + '</td><td>' + G.show(v.trace.flag) + '</td><td>' + (d > 0 ? '+' : '') + d + ' ' + G.cfg.unidad + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    });
  }
  $('#vi-trace').addEventListener('click', function () {
    var v = cur;
    if (!v) return;
    if (!ready(v)) return;
    function go() {
      if (gk.consentT) { trace(v); return; }
      traceBox('<p class="sub">El vídeo se envía a Grassy (GolfKit) para seguir la bola. Según sus condiciones no lo usa para entrenar sus modelos, y la app le pide borrarlo en cuanto llega el resultado. Envía solo golpes tuyos, sin otras personas en la imagen. <a href="https://api.golfkit.dev/terms" target="_blank" rel="noopener">Condiciones</a>.</p>' +
        '<button type="button" class="btn ok" id="t-ok">De acuerdo, medir</button>');
      $('#t-ok').addEventListener('click', function () { gk.consentT = new Date().toISOString(); saveGk(); trace(v); });
    }
    if (v.view === 'down_the_line') { go(); return; }
    traceBox('<p class="note warn">Este vídeo está marcado «De frente». El trazador solo funciona grabando desde atrás.</p><button type="button" class="btn" id="t-behind">Sí está grabado desde atrás</button>');
    $('#t-behind').addEventListener('click', function () { v.view = 'down_the_line'; vids.put(v).catch(function () {}); go(); });
  });
  function trace(v) {
    if (busy) return; busy = true; EN.lock(); stopTrace(); traceBox(note('Subiendo el vídeo… no cierres la app.'));
    api('tracer', v.blob, v.type).then(function (d) {
      busy = false; v.jobT = d.jobId;
      return vids.put(v).catch(function () {}).then(function () { fetchTrace(v); });
    }, function (e) {
      busy = false; EN.unlock();
      if (cur === v) traceBox(note(e.status === 404 ? 'Tu puente es anterior al trazador: copia otra vez su código (abajo) y pégalo en Cloudflare.' : e.message, 'warn'));
    });
  }
  function drop(jobId) { api('delete_swing_analysis', { jobId: jobId }).catch(function () {}); }
  function fetchTrace(v) {
    busy = true; EN.lock(); if (cur === v) traceBox(note('Buscando la bola…'));
    var job = v.jobT, tries = 0;
    function lost(msg) {                       // sin trayectoria: GolfKit devuelve el coste
      delete v.jobT; vids.put(v).catch(function () {}); drop(job);
      if (cur === v) traceBox(note(msg || 'No se ha visto la bola. Cuando no encuentra la trayectoria, GolfKit devuelve el coste.', 'warn'));
    }
    function again(secs) {
      if (++tries >= 15) throw new Error('Está tardando más de lo normal.');
      return sleep((secs || 4) * 1000).then(once);
    }
    function once() {
      return api('get_shot_tracer', { jobId: job }).then(function (d) {
        if (d.drawing && d.drawing.points) {
          v.trace = { ts: Date.now(), drawing: d.drawing }; delete v.jobT; vids.put(v).catch(function () {}); drop(job); EN.buzz([100, 60, 100]);
          if (cur === v) { showTrace(v); vi.currentTime = 0; var p = vi.play(); if (p && p.catch) p.catch(function () {}); }
          return;
        }
        if (d.tracked === false || /untrack|no.?path|fail|reject|error|expired|deleted|refund/i.test(String(d.status || ''))) return lost(d.message);
        return again(d.retryAfterSeconds);
      }, function (e) {
        if (e.status === 409) return again(e.retry);
        if (e.status === 404 || e.status === 422) return lost(e.message);
        throw e;
      });
    }
    once().catch(function (e) {
      if (cur !== v) return;
      traceBox(note(e.message, 'warn') + '<button type="button" class="btn" id="t-again">Volver a consultar (sin pagar otra vez)</button>');
      $('#t-again').addEventListener('click', function () { if (!busy) fetchTrace(v); });
    }).then(function () { busy = false; EN.unlock(); });
  }

  /* =============== análisis =============== */
  function anas() {
    var v = EN.get('golfanalisis', []); v = Array.isArray(v) ? v : [];
    var fresh = v.filter(function (a) { return Date.now() - a.ts < KEEP; });
    if (fresh.length !== v.length) EN.set('golfanalisis', fresh);
    return fresh;
  }
  function setAna(a) { var v = anas().filter(function (x) { return x.jobId !== a.jobId; }); v.push(a); if (!EN.set('golfanalisis', v)) toast('No cabe el resultado en este móvil'); paintAnas(); }
  function delAna(id) { EN.set('golfanalisis', anas().filter(function (x) { return x.jobId !== id; })); paintAnas(); }
  var busy = false;
  function jobBox(html) { $('#job').hidden = false; $('#job-body').innerHTML = html; }
  function note(msg, cls) { return '<p class="note ' + (cls || '') + '">' + esc(msg) + '</p>'; }

  function ready(v) {                         // ¿se puede enviar este vídeo?
    if (busy) { toast('Espera a que termine el envío en curso'); return false; }
    if (!gk.url || !gk.pin) { toast('Primero conecta con GolfKit (abajo)'); $('#gk-url').scrollIntoView({ block: 'center' }); return false; }
    if (v.blob.size > MAXB) { toast('El vídeo pasa de 60 MB: graba solo un golpe'); return false; }
    if (duration() > 60) { toast('Máximo 60 segundos'); return false; }
    if (['video/mp4', 'video/quicktime', 'video/webm'].indexOf(v.type) < 0) { toast('Formato no admitido: MP4, MOV o WebM'); return false; }
    return true;
  }
  $('#vi-analyze').addEventListener('click', function () {
    var v = cur;
    if (!v || !ready(v)) return;
    if (!gk.consent) {
      jobBox('<p><b>Antes de enviar tu primer vídeo</b></p><p class="sub">El vídeo se envía a Grassy (GolfKit), que lo procesa con seguimiento corporal (puede considerarse un dato biométrico), lo conserva junto con los resultados y puede usarlo para mejorar y entrenar sus modelos hasta que pidas borrarlo. <a href="https://api.golfkit.dev/terms" target="_blank" rel="noopener">Condiciones</a>.</p>' +
        '<p class="sub">Envía solo vídeos en los que salgas tú y nadie más. No envíes vídeos de menores.</p>' +
        '<label class="chk"><input type="checkbox" id="ok-c"><span>Soy quien sale, soy mayor de edad y acepto el envío</span></label><button type="button" class="btn ok" id="ok-go" disabled>Continuar</button>');
      $('#ok-c').addEventListener('change', function () { $('#ok-go').disabled = !this.checked; });
      $('#ok-go').addEventListener('click', function () { gk.consent = new Date().toISOString(); saveGk(); upload(v); });
      $('#job').scrollIntoView({ block: 'start' });
    } else upload(v);
  });

  function upload(v) {
    busy = true; EN.lock(); jobBox(note('Subiendo el vídeo… no cierres la app.')); $('#job').scrollIntoView({ block: 'start' });
    var q = '?club=' + encodeURIComponent(G.clubEn[v.club] || '') + '&view=' + v.view + '&handedness=' + G.cfg.mano;
    api('upload' + q, v.blob, v.type).then(function (d) {
      busy = false;
      var a = { jobId: d.jobId, ts: Date.now(), club: v.club, view: v.view, price: d.analysisPriceMicros, state: 'subido' };
      setAna(a); confirmJob(a);
    }, function (e) { busy = false; EN.unlock(); jobBox(note(e.message, 'warn')); });
  }
  function confirmJob(a) {
    jobBox('<p>Vídeo subido. El análisis cuesta <b>' + (a.price ? dollars(a.price) : 'lo que marque tu cuenta') + '</b> de tu saldo GolfKit.</p><p class="sub">Si el vídeo no se puede analizar (no se ve el swing entero o el cuerpo), también se cobra, salvo la primera vez.</p>' +
      '<div class="row"><button type="button" class="btn ok grow" id="j-go">Analizar</button><button type="button" class="btn grow" id="j-no">Cancelar</button></div>');
    $('#j-go').addEventListener('click', function () { a.state = 'enviado'; setAna(a); poll(a); });
    $('#j-no').addEventListener('click', function () { remove(a); });
  }
  function remove(a) {
    api('delete_swing_analysis', { jobId: a.jobId }).then(function () { delAna(a.jobId); $('#job').hidden = true; toast('Borrado en GolfKit'); },
      function (e) { if (e.status === 404) { delAna(a.jobId); $('#job').hidden = true; } else jobBox(note('No se pudo borrar: ' + e.message, 'warn')); });
  }
  var sleep = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  function poll(a) {
    if (busy) return; busy = true; EN.lock();
    jobBox(note('Analizando tu swing… suele tardar unos minutos. Deja la app abierta.')); $('#job').scrollIntoView({ block: 'start' });
    var tries = 0;
    function once() {
      return api('get_swing_status', { jobId: a.jobId }).then(function (d) {
        var st = String(d.status || '');
        if (st === 'ready') return results(a);
        if (/fail|reject|error|expired|deleted|cancel|refund/i.test(st)) {
          a.state = 'error'; a.msg = String(d.message || d.reason || (d.error && d.error.message) || st); setAna(a); jobBox(note('No se pudo analizar: ' + a.msg, 'warn')); return;
        }
        if (++tries >= 40) throw new Error('Está tardando mucho. Vuelve a consultarlo en «Mis análisis» dentro de un rato.');
        return sleep(3000).then(once);
      });
    }
    once().catch(function (e) { jobBox(note(e.message, 'warn') + '<button type="button" class="btn" id="j-retry">Volver a consultar</button>'); $('#j-retry').addEventListener('click', function () { poll(a); }); })
      .then(function () { busy = false; EN.unlock(); });
  }
  function results(a) {
    var id = { jobId: a.jobId };
    function safe(p) { return p.catch(function (e) { return { error_: e.message }; }); }
    return Promise.all([safe(api('get_swing_score', id)), safe(api('get_swing_findings', id)), safe(api('get_swing_coaching', id))]).then(function (r) {
      // Si alguna parte ha fallado se deja «en proceso»: al pulsar «Ver» se vuelve a pedir.
      a.state = r.some(function (x) { return x.error_; }) ? 'enviado' : 'listo';
      a.score = clean(r[0]); a.findings = clean(r[1]); a.coaching = clean(r[2]); setAna(a); showResult(a); EN.buzz([100, 60, 100]);
    });
  }

  /* ---------- pintar la respuesta, venga como venga ---------- */
  var SKIP = { terms: 1, usage: 1, jobId: 1, requestId: 1, agentGuidance: 1, status: 1, charged: 1 };
  function isImage(s) { return typeof s === 'string' && s.length > 200 && /^(data:image\/(png|jpe?g|webp);base64,|\/9j\/|iVBOR|UklGR)/.test(s); }
  function clean(o) {                       // quita lo que no es para el jugador y las imágenes (no se guardan)
    if (Array.isArray(o)) return o.map(clean);
    if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { if (!SKIP[k] && !isImage(o[k])) r[k] = clean(o[k]); }); return r; }
    return o;
  }
  var LABEL = { score: 'Puntuación', swingScore: 'Puntuación', grade: 'Nota', deductions: 'Dónde pierdes puntos', breakdown: 'Desglose', findings: 'Hallazgos', keyFindings: 'Hallazgos clave', faults: 'Fallos', checks: 'Comprobaciones', ballFlight: 'Vuelo de bola estimado', drills: 'Ejercicios', coaching: 'Consejos', research: 'Referencias', title: '', name: '', description: '', summary: '', message: '', error_: 'Aviso' };
  function label(k) { return k in LABEL ? LABEL[k] : k.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function prim(v) {
    if (typeof v === 'number') return esc(fmt(v, Math.abs(v) < 10 ? 2 : 1));
    if (typeof v === 'boolean') return v ? 'Sí' : 'No';
    var s = String(v);
    return /^https:\/\/[^\s"'<>]+$/.test(s) ? '<a href="' + esc(s) + '" target="_blank" rel="noopener noreferrer">' + esc(s) + '</a>' : esc(s);
  }
  function pretty(v, depth) {
    if (v == null || v === '' || depth > 6) return '';
    if (Array.isArray(v)) {
      if (!v.length) return '';
      if (v.every(function (x) { return typeof x !== 'object'; })) return '<ul>' + v.map(function (x) { return '<li>' + prim(x) + '</li>'; }).join('') + '</ul>';
      return v.map(function (x) { return '<div class="it">' + pretty(x, depth + 1) + '</div>'; }).join('');
    }
    if (typeof v !== 'object') return '<span>' + prim(v) + '</span>';
    return Object.keys(v).map(function (k) {
      var x = v[k], l = label(k);
      if (x == null || x === '') return '';
      if (typeof x !== 'object') return '<div>' + (l ? '<b>' + esc(l) + ':</b> ' : '') + prim(x) + '</div>';
      var inner = pretty(x, depth + 1);
      return inner ? (l ? '<h4>' + esc(l) + '</h4>' : '') + inner : '';
    }).join('');
  }
  function showResult(a) {
    var s = a.score || {}, num = s.score != null ? s.score : s.swingScore, rest = {};
    Object.keys(s).forEach(function (k) { if (k !== 'score' && k !== 'swingScore' && k !== 'grade') rest[k] = s[k]; });
    var head = typeof num === 'number' ? '<div class="score"><b>' + esc(fmt(num, 0)) + '</b><span class="sub">Puntuación del swing' + (s.grade ? ' · nota ' + esc(s.grade) : '') + '</span></div>' : '';
    function block(t, o) { var h = pretty(o, 0); return h ? '<h3>' + t + '</h3><div class="kv">' + h + '</div>' : ''; }
    jobBox(head + '<p class="sub">' + esc(G.clubName(a.club)) + ' · ' + (VIEW[a.view] || '') + ' · ' + when(a.ts) + '. GolfKit responde en inglés.</p>' +
      block('Lo más importante', a.findings) + block('Cómo corregirlo', a.coaching) + block('Desglose de la puntuación', head ? rest : s) +
      '<button type="button" class="btn" id="j-frames">Ver posiciones clave del swing</button><div class="frames" id="frames"></div>' +
      '<p class="sub">Data by Grassy (GolfKit). Orientación general de golf, no es consejo médico: si algo duele, para.</p>' +
      '<button type="button" class="btn danger" id="j-del">Borrar este análisis y el vídeo en GolfKit</button>');
    $('#j-frames').addEventListener('click', function () {
      var b = this; b.disabled = true; b.textContent = 'Cargando…';
      api('get_swing_frames', { jobId: a.jobId }).then(function (d) {
        var found = images(d, '');
        $('#frames').innerHTML = found.map(function (f) { return '<figure><img src="' + f.src + '" alt="' + esc(f.label) + '"><figcaption>' + esc(f.label) + '</figcaption></figure>'; }).join('');
        b.textContent = found.length ? 'Posiciones clave' : 'No han llegado imágenes';
      }, function (e) { b.disabled = false; b.textContent = 'Ver posiciones clave del swing'; toast(e.message); });
    });
    $('#j-del').addEventListener('click', function () {
      var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro? Toca otra vez'; return; }
      remove(a);
    });
  }
  function images(o, name) {
    var out = [];
    if (isImage(o)) {
      var src = o.indexOf('data:') === 0 ? o : 'data:image/' + (o.charAt(0) === '/' ? 'jpeg' : o.charAt(0) === 'i' ? 'png' : 'webp') + ';base64,' + o;
      if (/^data:image\/[a-z]+;base64,[A-Za-z0-9+\/=\s]+$/.test(src)) out.push({ src: src, label: name });
    } else if (o && typeof o === 'object') {
      var own = o.label || o.phase || o.caption || o.name;
      Object.keys(o).forEach(function (k) { out = out.concat(images(o[k], own ? String(own) : (/^\d+$/.test(k) ? name : k))); });
    }
    return out;
  }
  function paintAnas() {
    var v = anas().slice().sort(function (a, b) { return b.ts - a.ts; });
    var ST = { subido: 'sin confirmar', enviado: 'en proceso', listo: 'listo', error: 'no se pudo' };
    $('#anas').innerHTML = v.length ? v.map(function (a) {
      var n = a.score && (a.score.score != null ? a.score.score : a.score.swingScore);
      var old = a.state === 'subido' && Date.now() - a.ts > SUBMIT_MS;
      return '<li><span><b>' + esc(G.clubName(a.club)) + ' · ' + (VIEW[a.view] || '') + (typeof n === 'number' ? ' · ' + esc(fmt(n, 0)) + ' puntos' : '') + '</b><small>' + when(a.ts) + ' · ' + (old ? 'caducado' : ST[a.state] || '') + '</small></span><button type="button" class="btn sm" data-job="' + esc(a.jobId) + '">' + (old || a.state === 'error' ? 'Borrar' : 'Ver') + '</button></li>';
    }).join('') : '<li><span class="sub">Aún no hay análisis. Los resultados se guardan 6 meses.</span></li>';
    $$('#anas [data-job]').forEach(function (b) { b.addEventListener('click', function () {
      var a = anas().filter(function (x) { return x.jobId === b.dataset.job; })[0]; if (!a) return;
      if (busy) { toast('Espera a que termine el análisis en curso'); return; }
      if (a.state === 'error' || (a.state === 'subido' && Date.now() - a.ts > SUBMIT_MS)) { remove(a); return; }
      if (a.state === 'listo') showResult(a); else if (a.state === 'enviado') poll(a); else confirmJob(a);
      $('#job').scrollIntoView({ block: 'start' });
    }); });
  }

  /* =============== arranque =============== */
  G.onTab = function (t) {
    if (t === 'swing') { paintClubs(); paintGuide(); paintVids(); paintAnas(); }
    else { stopCam(); camUi(false); vi.pause(); }
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible' && !$('#cam').hidden) { stopCam(); camUi(false); } });
  G.start();
})();
