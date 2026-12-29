/* Campo y Driving Range: sesiones de práctica, distancias por palo y golpes.
   El vídeo y el análisis del swing están en golf-swing.js. Se guarda en este móvil (y online: nube-entreno.js). */
(function () {
  'use strict';
  var $ = EN.$, $$ = EN.$$, esc = EN.esc, fmt = EN.fmt;
  var G = window.GOLF = {};

  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function list(n) { var v = EN.get('entreno:golf:' + n, []); return Array.isArray(v) ? v : []; }
  function save(n, v) { if (!EN.set('entreno:golf:' + n, v)) toast('No se pudo guardar: el almacenamiento está lleno'); }
  function add(n, rec) { var v = list(n); rec.id = uid(); rec.ts = Date.now(); v.push(rec); save(n, v); EN.persist(); return rec; }
  function when(ts) { var d = new Date(ts); return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }

  var cfg = EN.get('entreno:golf:cfg', {}) || {};
  if (cfg.unidad !== 'yd') cfg.unidad = 'm';
  if (cfg.mano !== 'left') cfg.mano = 'right';
  function saveCfg(campo) { var c = EN.get('entreno:golf:cfg', {}) || {}; c[campo] = cfg[campo]; EN.set('entreno:golf:cfg', c); }
  var Y = 1.0936133;
  function show(m) { return Math.round(cfg.unidad === 'yd' ? m * Y : m); }          // se guarda siempre en metros
  function toM(v) { return cfg.unidad === 'yd' ? v / Y : v; }
  G.toast = toast; G.uid = uid; G.cfg = cfg;

  /* =============== pestañas =============== */
  var TABS = ['practica', 'palos', 'golpes', 'swing'];
  function showTab(t) {
    if (TABS.indexOf(t) < 0) t = 'practica';
    TABS.forEach(function (k) { $('#pn-' + k).hidden = k !== t; });
    $('#tb-' + t).checked = true;
    try { history.replaceState(null, '', '#' + t); } catch (e) {}
    if (t === 'palos') paintPalos();
    if (t === 'golpes') paintGolpes();
    if (G.onTab) G.onTab(t);
    window.scrollTo(0, 0);
  }
  G.showTab = showTab;
  TABS.forEach(function (k) { $('#tb-' + k).addEventListener('change', function () { showTab(k); }); });

  function chips(box, items, isOn, onTap) {
    box.innerHTML = items.map(function (x) { return '<button type="button" class="chip" data-v="' + esc(x[0]) + '" aria-pressed="' + (isOn(x[0]) ? 'true' : 'false') + '">' + esc(x[1]) + '</button>'; }).join('');
    $$('.chip', box).forEach(function (b) { b.addEventListener('click', function () { onTap(b.dataset.v); }); });
  }

  /* =============== PRACTICAR =============== */
  var FOCOS = [
    { k: 'base', n: 'Postura y agarre', d: [['Revisión antes de cada bola', 'Agarre, pies al ancho de los hombros, inclinación desde la cadera, brazos colgando. 10 bolas a medio swing.'], ['Palo en los pies', 'Deja un palo en el suelo apuntando paralelo al objetivo y alinea pies, cadera y hombros con él.']] },
    { k: 'giro', n: 'Giro en la subida', d: [['Brazos cruzados', 'Sin bola: brazos cruzados en el pecho y gira hasta que el hombro delantero llegue bajo la barbilla. 10 repeticiones antes de pegar.'], ['Pies juntos', '10 bolas con los pies casi juntos y un hierro 8: obliga a girar sin balancearte.']] },
    { k: 'bajada', n: 'Bajada: cadera primero', d: [['Paso al golpear', 'Pies juntos; al subir, da el paso con el pie delantero y después baja los brazos. 10 bolas suaves.'], ['Pausa arriba', 'Cuenta «uno» arriba antes de bajar, empezando por la cadera.']] },
    { k: 'contacto', n: 'Contacto: ni gordas ni toppings', d: [['Toalla detrás', 'Pon una toalla 10 cm detrás de la bola. Si la tocas, pegas al suelo antes.'], ['Marca en el suelo', 'Dibuja una línea; la chuleta debe empezar en la línea o delante, nunca detrás.'], ['Peso delante', 'En el impacto, el peso en el pie delantero y las manos por delante de la bola.']] },
    { k: 'slice', n: 'Quitar el slice', d: [['Puerta de dos fundas', 'Pon una funda fuera y detrás de la bola: si la tocas, estás bajando por fuera.'], ['Agarre más fuerte', 'Gira un poco las dos manos hacia el lado contrario al objetivo: se deben ver 2–3 nudillos de la mano de arriba.'], ['Cara cerrada', 'En medio swing, intenta que la cara apunte a un poco {I} del objetivo al pasar por la bola.']] },
    { k: 'hook', n: 'Quitar el hook', d: [['Agarre neutro', 'Se deben ver unos 2 nudillos de la mano de arriba.'], ['Cadera que gira', 'Si las caderas se frenan, las manos cierran la cara. Termina con el pecho mirando al objetivo.']] },
    { k: 'ritmo', n: 'Ritmo y equilibrio', d: [['Cuenta 3 a 1', 'Cuenta «uno, dos, tres» en la subida y «uno» en la bajada.'], ['Aguanta el final', 'Mantén el final 3 segundos hasta que caiga la bola. Si te caes, baja la fuerza al 80 %.']] },
    { k: 'driver', n: 'Driver', d: [['Bola adelantada', 'Bola a la altura del talón delantero, tee alto (media bola por encima de la cara).'], ['Golpear subiendo', 'Hombro de atrás un poco más bajo en la postura; coloca una funda delante de la bola y no la toques.']] },
    { k: 'corto', n: 'Juego corto', d: [['Toalla a 20 m', 'Chips a una toalla: cuenta cuántos de 10 caen encima. Cambia la distancia a 10 y 30 m.'], ['Reloj', 'Con el wedge, subidas hasta las 7, 9 y 10 del reloj: anota la distancia de cada una.']] },
    { k: 'putt', n: 'Putt', d: [['Puerta', 'Dos tees algo más anchos que la cabeza del putter. 20 bolas sin tocarlos.'], ['Escalera', 'Putts a 3, 6 y 9 m intentando dejar la bola en un radio de 60 cm.']] }
  ];
  function hand(s) {
    var zurdo = cfg.mano === 'left';
    return s.replace(/\{I\}/g, zurdo ? 'a la derecha' : 'a la izquierda').replace(/\{D\}/g, zurdo ? 'a la izquierda' : 'a la derecha')
      .replace(/(^|\s)(a|hacia) a la /g, '$1$2 la ');      // «hacia {I}» no debe dar «hacia a la izquierda»
  }
  var draft = EN.get('golfsesion', {}) || {};          // sesión a medias (no entra en las copias)
  draft.bolas = draft.bolas || 0;
  // notas: la sensación de cada bola, en orden (null si se contó sin valorar)
  if (!Array.isArray(draft.notas)) draft.notas = [];
  while (draft.notas.length < draft.bolas) draft.notas.push(null);
  function media(a) { return a.length ? fmt(a.reduce(function (s, n) { return s + n; }, 0) / a.length, 1) : ''; }
  function valoradas(a) { return (a || []).filter(function (n) { return typeof n === 'number'; }); }
  function keepDraft() { EN.set('golfsesion', draft); }
  $('#foco').innerHTML = FOCOS.map(function (f) { return '<option value="' + f.k + '">' + esc(f.n) + '</option>'; }).join('');
  function paintDrills() {
    var f = FOCOS.filter(function (x) { return x.k === $('#foco').value; })[0] || FOCOS[0];
    $('#drills').innerHTML = f.d.map(function (d) { return '<div class="drill"><b>' + esc(d[0]) + '</b><span class="sub">' + esc(hand(d[1])) + '</span></div>'; }).join('');
  }
  function paintBolas() {
    $('#bolas').innerHTML = draft.bolas + ' <small>bolas</small>';
    $('#cesta').innerHTML = draft.notas.slice(-60).map(function (n) { return '<i>' + (typeof n === 'number' ? n : '') + '</i>'; }).join('');
    var v = valoradas(draft.notas), u = draft.notas[draft.notas.length - 1];
    $('#media').textContent = v.length ? 'Media ' + media(v) + ' ★ en ' + v.length + (v.length === 1 ? ' bola' : ' bolas') + (typeof u === 'number' ? ' · última: ' + u + ' ★' : '') : '';
    var f = FOCOS.filter(function (x) { return x.k === $('#foco').value; })[0];
    $('#rotulo').textContent = (draft.lugar === 'campo' ? 'Campo' : 'Driving Range') + (f ? ' · ' + f.n : '');
  }
  function paintVal() {
    chips($('#val'), [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], function (v) { return +v === draft.val; }, function (v) { draft.val = +v; keepDraft(); paintVal(); });
  }
  $('#foco').value = draft.foco || 'base';
  $('#lug-' + (draft.lugar === 'campo' ? 'campo' : 'range')).checked = true;
  $('#ses-nota').value = draft.nota || '';
  $('#foco').addEventListener('change', function () { draft.foco = this.value; keepDraft(); paintDrills(); paintBolas(); });
  ['range', 'campo'].forEach(function (k) { $('#lug-' + k).addEventListener('change', function () { draft.lugar = k; keepDraft(); paintBolas(); }); });
  $('#ses-nota').addEventListener('input', function () { draft.nota = this.value; keepDraft(); });
  $$('[data-add]').forEach(function (b) { b.addEventListener('click', function () {
    if (!draft.ini) draft.ini = Date.now();
    draft.bolas = Math.max(0, draft.bolas + +b.dataset.add);
    draft.notas.length = Math.min(draft.notas.length, draft.bolas);
    while (draft.notas.length < draft.bolas) draft.notas.push(null);
    keepDraft(); paintBolas(); EN.buzz(15);
  }); });
  $$('[data-est]').forEach(function (b) { b.addEventListener('click', function () {
    if (!draft.ini) draft.ini = Date.now();
    draft.notas.push(+b.dataset.est); draft.bolas = draft.notas.length; keepDraft(); paintBolas(); EN.buzz(15);
  }); });
  $('#ses-save').addEventListener('click', function () {
    if (!draft.bolas && !(draft.nota || '').trim() && !draft.val) { toast('Apunta bolas, una nota o una valoración'); return; }
    var min = draft.ini ? Math.min(600, Math.max(1, Math.round((Date.now() - draft.ini) / 60000))) : null;
    add('sesiones', { lugar: draft.lugar || 'range', foco: $('#foco').value, bolas: draft.bolas, nota: (draft.nota || '').trim(), val: draft.val || null, min: min, estrellas: valoradas(draft.notas) });
    draft = { bolas: 0, notas: [], lugar: draft.lugar, foco: draft.foco }; keepDraft();
    $('#ses-nota').value = ''; paintBolas(); paintVal(); paintSesiones(); toast('Sesión guardada');
  });
  function delBtn(n, id, label) { return '<button type="button" class="x" data-del="' + n + '" data-id="' + esc(id) + '" aria-label="Borrar ' + label + '">✕</button>'; }
  function bindDel(box, after) {
    $$('[data-del]', box).forEach(function (b) { b.addEventListener('click', function () {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Borrar?'; setTimeout(function () { delete b.dataset.sure; b.textContent = '✕'; }, 3000); return; }
      save(b.dataset.del, list(b.dataset.del).filter(function (r) { return r.id !== b.dataset.id; })); after();
    }); });
  }
  function paintSesiones() {
    var v = list('sesiones').slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 8), box = $('#ses-list');
    box.innerHTML = v.length ? v.map(function (s) {
      var f = FOCOS.filter(function (x) { return x.k === s.foco; })[0];
      return '<li><span><b>' + (s.lugar === 'campo' ? 'Campo' : 'Range') + ' · ' + esc(f ? f.n : '') + '</b><small>' + when(s.ts) + ' · ' + (+s.bolas || 0) + ' bolas' + (s.min ? ' · ' + (+s.min || 0) + ' min' : '') + (valoradas(s.estrellas).length ? ' · ' + media(valoradas(s.estrellas)) + ' ★ (' + valoradas(s.estrellas).length + ' valoradas)' : '') + (s.val ? ' · sesión ' + (+s.val || 0) + '/5' : '') + (s.nota ? ' — ' + esc(s.nota) : '') + '</small></span>' + delBtn('sesiones', s.id, 'sesión') + '</li>';
    }).join('') : '<li><span class="sub">Aún no hay sesiones guardadas.</span></li>';
    bindDel(box, paintSesiones);
  }

  var WARM = ['Caminar deprisa 2 minutos', 'Giros de tronco con un palo sobre los hombros × 10 por lado', 'Bisagra de cadera con el palo en la espalda × 10', 'Círculos de hombros y muñecas × 10', 'Zancada con giro × 5 por lado', 'Swings suaves con dos palos a la vez × 10', '5 bolas con wedge, 5 con hierro 7 y 5 con driver, de menos a más'];
  $('#warm').innerHTML = WARM.map(function (w, i) { return '<label class="chk"><input type="checkbox" id="w' + i + '"><span>' + esc(w) + '</span></label>'; }).join('');
  var JUEGOS = [
    ['Solo tres palos', 'Juega 9 hoyos con un híbrido, un hierro 8 y un wedge (más el putter). Aprendes a fabricar golpes y medias distancias.'],
    ['La peor bola', 'Pega dos bolas y juega siempre desde la peor. Entrena la recuperación y la cabeza.'],
    ['Up & down', 'Desde 9 puntos alrededor del green, intenta acabar en 2 golpes (chip + putt). Apunta cuántos logras de 9.'],
    ['Rutina antes de pegar', 'En cada golpe: objetivo concreto, un swing de ensayo mirando el objetivo, alinear la cara y pegar antes de 10 segundos.'],
    ['Apunta al centro', 'Durante 9 hoyos apunta siempre al centro del green y anota los greens alcanzados.']
  ];
  $('#juegos').innerHTML = JUEGOS.map(function (j) { return '<div class="drill"><b>' + esc(j[0]) + '</b><span class="sub">' + esc(j[1]) + '</span></div>'; }).join('');

  /* =============== PALOS =============== */
  var CLUBS = [['dr', 'Driver'], ['m3', 'M3'], ['m5', 'M5'], ['h4', 'H4'], ['h5', 'H5'], ['i3', 'H.3'], ['i4', 'H.4'], ['i5', 'H.5'], ['i6', 'H.6'], ['i7', 'H.7'], ['i8', 'H.8'], ['i9', 'H.9'], ['pw', 'PW'], ['gw', 'GW 50°'], ['aw', '52°'], ['sw', 'SW 56°'], ['lw', 'LW 60°']];
  // Nombre que entiende el análisis del swing (GolfKit).
  var EN_NAMES = { dr: 'driver', m3: '3 wood', m5: '5 wood', h4: '4 hybrid', h5: '5 hybrid', i3: '3 iron', i4: '4 iron', i5: '5 iron', i6: '6 iron', i7: '7 iron', i8: '8 iron', i9: '9 iron', pw: 'pitching wedge', gw: 'gap wedge', aw: '52 degree wedge', sw: 'sand wedge', lw: 'lob wedge' };
  G.clubs = CLUBS; G.clubEn = EN_NAMES;
  G.clubName = function (k) { var c = CLUBS.filter(function (x) { return x[0] === k; })[0]; return c ? c[1] : ''; };
  var DEF_BAG = ['dr', 'm5', 'h4', 'i5', 'i6', 'i7', 'i8', 'i9', 'pw', 'sw'];
  function bag() { var b = EN.get('entreno:golf:bolsa', null); var ks = b && b.palos ? b.palos : DEF_BAG; return CLUBS.filter(function (c) { return ks.indexOf(c[0]) > -1; }); }
  G.bag = bag;
  var pick = { palo: null, dir: 'rec', cal: 'bien', src: 'manual' };

  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  function stats() {
    var by = {};
    list('tiros').forEach(function (t) { (by[t.palo] = by[t.palo] || []).push(t); });
    return bag().map(function (c) {
      var all = by[c[0]] || [], good = all.filter(function (t) { return t.cal !== 'mal'; }).map(function (t) { return t.m; });
      return { k: c[0], n: c[1], total: all.length, good: good.length, med: good.length ? median(good) : null, min: good.length ? Math.min.apply(null, good) : null, max: good.length ? Math.max.apply(null, good) : null,
        izq: all.filter(function (t) { return t.dir === 'izq'; }).length, der: all.filter(function (t) { return t.dir === 'der'; }).length };
    });
  }
  G.stats = stats; G.show = show; G.toM = toM;
  G.addTiro = function (rec) { add('tiros', rec); };

  function paintPalos() {
    var b = bag();
    if (!b.some(function (c) { return c[0] === pick.palo; })) pick.palo = b.length ? (b.filter(function (c) { return c[0] === 'i7'; })[0] || b[0])[0] : null;
    chips($('#palos-chips'), b, function (v) { return v === pick.palo; }, function (v) { pick.palo = v; paintPalos(); });
    chips($('#dir'), [['izq', 'Izquierda'], ['rec', 'Recta'], ['der', 'Derecha']], function (v) { return v === pick.dir; }, function (v) { pick.dir = v; paintPalos(); });
    chips($('#cal'), [['bien', 'Bueno'], ['reg', 'Regular'], ['mal', 'Malo']], function (v) { return v === pick.cal; }, function (v) { pick.cal = v; paintPalos(); });
    $$('.u').forEach(function (u) { u.textContent = '(' + (cfg.unidad === 'yd' ? 'yardas' : 'metros') + ')'; });
    paintStats(); paintQue(); paintTiros(); paintBolsa();
  }
  /* ---------- el campo visto desde arriba ---------- */
  function paintStats() {
    var S = stats(), con = S.filter(function (s) { return s.med != null; }), u = cfg.unidad;
    var M = window.GOLF_MAPA.mapa(con.map(function (s) { return { k: s.k, d: show(s.med), izq: s.izq, der: s.der, total: s.total }; }));
    var box = $('#mapa');
    box.innerHTML = '<i class="calle"></i><i class="elgreen"></i><i class="arena"></i><i class="agua"></i><i class="eltee"></i>' +
      M.arcos.map(function (a) { return '<i class="arco" style="top:' + a.y + 'px"><span>' + a.d + ' ' + u + '</span></i>'; }).join('') +
      M.items.map(function (b) {
        var d = con.filter(function (s) { return s.k === b.k; })[0];
        return '<button type="button" class="bola" data-k="' + b.k + '" style="left:' + b.x + '%;top:' + b.y + 'px" aria-pressed="' + (b.k === pick.palo) + '" aria-label="' + esc(d.n) + ', ' + show(d.med) + ' ' + u + '"><span class="p"></span><span class="n">' + esc(d.n) + '</span></button>';
      }).join('') +
      (con.length ? '' : '<p class="vacio">Anota golpes y aquí caerán tus bolas.</p>');
    $$('.bola', box).forEach(function (b) { b.addEventListener('click', function () { pick.palo = b.dataset.k; paintPalos(); }); });
    paintFicha(S);
    $('#tabla').innerHTML = con.length ? '<thead><tr><th>Palo</th><th>Golpes</th><th>Mín.</th><th>Mediana</th><th>Máx.</th><th title="Izquierda / derecha">I/D</th></tr></thead><tbody>' + con.map(function (s) {
      return '<tr><td><b>' + esc(s.n) + '</b></td><td>' + s.good + (s.total > s.good ? ' <span class="dn">+' + (s.total - s.good) + '</span>' : '') + '</td><td>' + show(s.min) + '</td><td><b>' + show(s.med) + '</b></td><td>' + show(s.max) + '</td><td>' + s.izq + '/' + s.der + '</td></tr>';
    }).join('') + '</tbody>' : '';
  }
  function paintFicha(S) {
    var i = -1; S.forEach(function (s, n) { if (s.k === pick.palo) i = n; });
    var s = S[i], o = $('#ficha'), u = cfg.unidad;
    if (!s) { o.innerHTML = ''; return; }
    if (s.med == null) { o.innerHTML = '<div class="fila"><b>' + esc(s.n) + '</b><span class="sub">sin golpes anotados</span></div>'; return; }
    var rec = s.total - s.izq - s.der, up = S[i - 1], gap = up && up.med != null ? up.med - s.med : null;
    o.innerHTML = '<div class="fila"><b>' + esc(s.n) + '</b><span class="sub">' + show(s.min) + '–' + show(s.max) + ' ' + u + '</span><span class="dist">' + show(s.med) + ' ' + u + '</span></div>' +
      '<div class="lados" aria-hidden="true"><i style="flex:' + s.izq + ';background:var(--sand)"></i><i style="flex:' + rec + ';background:var(--a)"></i><i style="flex:' + s.der + ';background:var(--water)"></i></div>' +
      '<div class="fila sub"><span>Izquierda ' + s.izq + '</span><span>Recta ' + rec + '</span><span>Derecha ' + s.der + '</span></div>' +
      (gap != null && (gap < 5 || gap > 18) ? '<p class="note warn">Hueco de ' + show(gap) + ' ' + u + ' con ' + esc(up.n) + (gap < 5 ? ': casi hacen lo mismo.' : ': te falta un golpe intermedio.') + '</p>' : '');
  }
  function paintQue() {
    var v = EN.num($('#obj').value), o = $('#que');
    var S = stats().filter(function (s) { return s.med != null; });
    if (v == null) { o.textContent = ''; return; }
    if (!S.length) { o.textContent = 'Todavía no hay golpes anotados.'; return; }
    var m = toM(v), best = S.slice().sort(function (a, b) { return Math.abs(a.med - m) - Math.abs(b.med - m); })[0];
    var diff = best.med - m;
    o.innerHTML = '<b>' + esc(best.n) + '</b> · sueles hacer ' + show(best.med) + ' ' + cfg.unidad + (Math.abs(diff) > 4 ? (diff > 0 ? ' (te pasarías un poco: agarra el palo más corto)' : ' (te quedarías corto: valora un palo más largo)') : '') + (best.good < 5 ? '. Con pocos golpes anotados: tómalo como orientación.' : '.');
  }
  $('#obj').addEventListener('input', paintQue);
  function paintTiros() {
    var v = list('tiros').slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 10), box = $('#tiros-list');
    var D = { izq: 'izquierda', rec: 'recta', der: 'derecha' }, C = { bien: 'bueno', reg: 'regular', mal: 'malo' };
    box.innerHTML = v.length ? v.map(function (t) {
      return '<li><span><b>' + esc(G.clubName(t.palo)) + ' · ' + show(t.m) + ' ' + cfg.unidad + '</b><small>' + when(t.ts) + ' · ' + D[t.dir] + ' · ' + C[t.cal] + (t.src === 'gps' ? ' · GPS' : t.src === 'bandera' ? ' · bandera' : '') + '</small></span>' + delBtn('tiros', t.id, 'golpe') + '</li>';
    }).join('') : '<li><span class="sub">Aún no hay golpes.</span></li>';
    bindDel(box, paintPalos);
  }
  function paintBolsa() {
    var on = bag().map(function (c) { return c[0]; });
    chips($('#bolsa'), CLUBS, function (v) { return on.indexOf(v) > -1; }, function (v) {
      var i = on.indexOf(v); if (i > -1) on.splice(i, 1); else on.push(v);
      EN.set('entreno:golf:bolsa', { palos: on }); paintPalos();
    });
  }
  $('#dist').addEventListener('input', function () { pick.src = 'manual'; });
  $('#tiro-save').addEventListener('click', function () {
    var v = EN.num($('#dist').value);
    if (!pick.palo) { toast('Elige un palo'); return; }
    if (v == null || v <= 0 || v > 450) { toast('Escribe una distancia válida'); return; }
    add('tiros', { palo: pick.palo, m: Math.round(toM(v) * 10) / 10, dir: pick.dir, cal: pick.cal, src: pick.src });
    $('#dist').value = ''; pick.src = 'manual'; paintPalos(); toast('Golpe guardado'); EN.buzz(30);
  });
  ['m', 'yd'].forEach(function (u) { $('#uni-' + u).checked = cfg.unidad === u; $('#uni-' + u).addEventListener('change', function () {
    var v = EN.num($('#dist').value), o = EN.num($('#obj').value), vm = v == null ? null : toM(v), om = o == null ? null : toM(o);
    cfg.unidad = u; saveCfg('unidad');
    if (vm != null) $('#dist').value = show(vm); if (om != null) $('#obj').value = show(om);
    paintPalos();
  }); });
  ['right', 'left'].forEach(function (m) { $('#mano-' + m).checked = cfg.mano === m; $('#mano-' + m).addEventListener('change', function () { cfg.mano = m; saveCfg('mano'); paintDrills(); }); });

  /* ---------- GPS ---------- */
  function gpsFix() {                       // unos segundos escuchando y se queda con la lectura más precisa
    return new Promise(function (ok, no) {
      if (!navigator.geolocation) { no(new Error('Este navegador no da la posición.')); return; }
      var best = null, done = false, id, t;
      function end() {
        if (done) return; done = true; navigator.geolocation.clearWatch(id); clearTimeout(t);
        best ? ok(best) : no(new Error('No llega la señal GPS. Inténtalo al aire libre.'));
      }
      id = navigator.geolocation.watchPosition(function (p) {
        var c = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() };
        if (!best || c.acc < best.acc) best = c;
        if (best.acc <= 4) end();
      }, function (e) { if (e.code === 1) { done = true; navigator.geolocation.clearWatch(id); clearTimeout(t); no(new Error('Permite el acceso a la ubicación para medir.')); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
      t = setTimeout(end, 8000);
    });
  }
  function meters(a, b) {
    var R = 6371000, r = Math.PI / 180, dp = (b.lat - a.lat) * r, dl = (b.lon - a.lon) * r;
    var h = Math.pow(Math.sin(dp / 2), 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.pow(Math.sin(dl / 2), 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function mark() { var m = EN.get('golfmark', null); return m && Date.now() - m.ts < 2 * 3600 * 1000 ? m : null; }
  function gpsUi() { $('#gps-b').disabled = !mark(); if (mark()) $('#gps-st').textContent = 'Golpe marcado (±' + Math.round(mark().acc) + ' m). Camina hasta la bola.'; }
  $('#gps-a').addEventListener('click', function () {
    var b = this; b.disabled = true; $('#gps-st').textContent = 'Buscando señal… quédate quieto.';
    gpsFix().then(function (p) { EN.set('golfmark', p); gpsUi(); EN.buzz(60); }, function (e) { $('#gps-st').textContent = e.message; }).then(function () { b.disabled = false; });
  });
  $('#gps-b').addEventListener('click', function () {
    var b = this, a = mark(); if (!a) return; b.disabled = true; $('#gps-st').textContent = 'Buscando señal… quédate junto a la bola.';
    gpsFix().then(function (p) {
      var d = meters(a, p);
      $('#dist').value = show(d); pick.src = 'gps'; EN.del('golfmark');
      $('#gps-st').textContent = 'Medido: ' + show(d) + ' ' + cfg.unidad + ' (margen ±' + Math.round(a.acc + p.acc) + ' m). Elige dirección y contacto y guarda.';
      EN.buzz([60, 60, 60]);
    }, function (e) { $('#gps-st').textContent = e.message; b.disabled = false; });
  });

  /* =============== GOLPES =============== */
  // palos: w maderas, h hierros, z wedges
  var SHOTS = [
    { k: 'draw', n: 'Draw', p: 'wh', d: 'Curva suave hacia {I}. Pies y cadera apuntando un poco {D} del objetivo, cara del palo mirando al objetivo, swing siguiendo la línea de los pies.', e: 'Si sale recta a {D}: la cara se quedó abierta; cierra un poco el agarre.' },
    { k: 'fade', n: 'Fade', p: 'wh', d: 'Curva suave hacia {D}. Pies apuntando un poco {I} del objetivo, cara al objetivo, swing siguiendo los pies.', e: 'Si sale un slice grande: la cara está demasiado abierta respecto a los pies.' },
    { k: 'punch', n: 'Bajo (punch)', p: 'h', d: 'Bola un poco hacia el pie de atrás, manos delante, subida a 3/4 y final corto y bajo. Ideal contra el viento.', e: 'No intentes levantarla ni des más fuerte: más suave y más palo.' },
    { k: 'alto', n: 'Alto (globo)', p: 'wh', d: 'Bola adelantada, hombro de atrás un poco más bajo y final alto y completo.', e: 'Cuidado con quedarte atrás y pegar gorda.' },
    { k: 'trescuartos', n: 'Approach a 3/4', p: 'hz', d: 'Subida hasta que las manos lleguen a la altura de la cabeza, mismo ritmo que un swing entero. Sirve para distancias intermedias.', e: 'No frenes en la bajada: acelera siempre.' },
    { k: 'pitch', n: 'Pitch', p: 'z', d: 'Pies juntos y algo abiertos, bola en el centro, subida a media altura y gira el pecho al objetivo. Vuela alto y para pronto.', e: 'Las muñecas que «ayudan» a subir la bola dan toppings.' },
    { k: 'chip', n: 'Chip', p: 'hz', d: 'Pies muy juntos, peso delante, manos por delante, movimiento de hombros sin muñecas. Vuela poco y rueda mucho.', e: 'Gorda: el peso se fue atrás.' },
    { k: 'bunker', n: 'Salida de bunker', p: 'z', d: 'Cara abierta, pies abiertos, bola adelantada. Pega la arena unos 5 cm antes de la bola y termina el swing entero.', e: 'Frenar en la arena deja la bola dentro.' },
    { k: 'lob', n: 'Lob', p: 'z', d: 'Cara muy abierta, pies abiertos, subida amplia y suave. Sube mucho y para en seco. Necesita buena hierba bajo la bola.', e: 'En suelo duro el palo rebota: elige otro golpe.' },
    { k: 'rough', n: 'Desde el rough', p: 'hz', d: 'Palo más abierto (más loft), bola un poco atrás, agarre firme y bajada más vertical.', e: 'La hierba cierra la cara: apunta un pelín {D}.' },
    { k: 'cuesta', n: 'Con pendiente', p: 'hz', d: 'Hombros paralelos a la pendiente. Cuesta arriba: más palo. Cuesta abajo: menos palo y bola atrás. Bola por encima de los pies: se va a {I}; por debajo, a {D}.', e: 'Swing a 3/4 y manteniendo el equilibrio.' },
    { k: 'putt', n: 'Putt largo', p: 'p', d: 'Lee la caída desde el punto más bajo, ensaya mirando al hoyo y piensa en la velocidad antes que en la línea.', e: 'La mayoría se quedan cortos: que llegue un palmo más allá.' }
  ];
  function okRate(k) {
    var v = list('golpes').filter(function (g) { return g.golpe === k; }).slice(-30);
    var ok = v.filter(function (g) { return g.ok; }).length;
    return v.length ? ok + ' de ' + v.length + ' (' + Math.round(ok / v.length * 100) + ' %)' : 'sin intentos';
  }
  // Trayectorias en un cuadro de 44 × 70: draw y fade vistas desde arriba; el resto, de lado.
  var PATHS = {
    draw: ['M20 66 C 34 48, 40 24, 18 8', 18, 8, 1], fade: ['M20 66 C 6 48, 0 24, 22 8', 22, 8, 1],
    punch: ['M4 62 C 16 46, 28 44, 40 56', 40, 56], alto: ['M4 62 C 10 2, 30 2, 38 56', 38, 56], trescuartos: ['M4 62 C 14 14, 30 12, 38 56', 38, 56],
    pitch: ['M4 62 C 14 22, 30 20, 34 58', 34, 58], chip: ['M4 62 C 8 48, 16 48, 20 60 L 40 62', 40, 62], bunker: ['M8 62 C 14 30, 26 24, 36 46', 36, 46],
    lob: ['M8 62 C 8 -8, 30 -8, 30 54', 30, 54], rough: ['M4 62 C 14 34, 28 32, 40 58', 40, 58], cuesta: ['M4 66 C 14 20, 28 14, 40 42', 40, 42], putt: ['M8 66 C 8 44, 14 28, 30 12', 30, 12, 1]
  };
  function miniSvg(k) {
    var p = PATHS[k], flip = cfg.mano === 'left' && (k === 'draw' || k === 'fade');
    return '<span class="mini"><em>' + (p[3] ? 'desde arriba' : 'de lado') + '</em><svg viewBox="0 0 44 70" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '><path d="' + p[0] + '" fill="none" stroke="var(--trazo)" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/><circle cx="' + p[1] + '" cy="' + p[2] + '" r="3" fill="#fff"/></svg></span>';
  }
  var abierto = null;
  function paintLibro() {
    var box = $('#libro'), sel = SHOTS.map(function (s) { return s.k; }).indexOf(abierto);
    var det = '';
    if (sel > -1) {
      var x = SHOTS[sel];
      det = '<div class="shot-det" id="det"><b>' + esc(x.n) + '</b><p>' + esc(hand(x.d)) + '</p><p class="sub"><b>Error típico:</b> ' + esc(hand(x.e)) + '</p><div class="row"><button type="button" class="btn ok sm grow" data-ok="1">Me salió</button><button type="button" class="btn sm grow" data-ok="0">No salió</button></div></div>';
    }
    var after = sel < 0 ? -1 : Math.min(SHOTS.length - 1, sel | 1);      // el detalle va al final de su fila
    box.innerHTML = '<div class="shots">' + SHOTS.map(function (s, i) {
      return '<button type="button" class="shot" data-k="' + s.k + '" aria-expanded="' + (s.k === abierto) + '">' + miniSvg(s.k) + '<span class="txt"><b>' + esc(s.n) + '</b><small>' + okRate(s.k) + '</small></span></button>' + (i === after ? det : '');
    }).join('') + '</div>';
    $$('.shot', box).forEach(function (b) { b.addEventListener('click', function () { abierto = abierto === b.dataset.k ? null : b.dataset.k; paintLibro(); }); });
    $$('#det [data-ok]', box).forEach(function (b) { b.addEventListener('click', function () { add('golpes', { golpe: abierto, ok: b.dataset.ok === '1' }); EN.buzz(20); paintGolpes(); }); });
  }
  var reto = null;
  function newReto() {
    var b = bag(), c = b.length ? b[Math.floor(Math.random() * b.length)] : ['i7', 'H.7'];
    var type = /^(dr|m|h)/.test(c[0]) ? 'w' : /^i/.test(c[0]) ? 'h' : 'z';
    var opts = SHOTS.filter(function (s) { return s.p.indexOf(type) > -1 && s.k !== 'rough' && s.k !== 'cuesta' && !(c[0] === 'dr' && s.k === 'punch'); });
    var s = opts[Math.floor(Math.random() * opts.length)];
    var st = stats().filter(function (x) { return x.k === c[0]; })[0];
    var full = ['draw', 'fade', 'alto'].indexOf(s.k) > -1;
    reto = { golpe: s.k, palo: c[0], n: s.n, club: c[1], d: hand(s.d), meta: full && st && st.med != null ? 'Objetivo: ' + show(st.med) + ' ' + cfg.unidad : 'Elige un objetivo concreto' };
    $('#reto').innerHTML = '<p class="big-n" style="font-size:1.8rem">' + esc(reto.club) + ' · ' + esc(reto.n) + '</p><p><b>' + esc(reto.meta) + '</b></p><p class="sub">' + esc(reto.d) + '</p>';
    $('#reto-res').hidden = false; $('#reto-new').textContent = 'Saltar reto';
  }
  function marcador() {
    var hoy = new Date().toDateString(), v = list('golpes').filter(function (g) { return g.reto && new Date(g.ts).toDateString() === hoy; });
    $('#reto-marcador').textContent = v.length ? 'Retos de hoy: ' + v.filter(function (g) { return g.ok; }).length + ' de ' + v.length : '';
  }
  function endReto(ok) {
    if (!reto) return;
    add('golpes', { golpe: reto.golpe, palo: reto.palo, ok: ok, reto: true }); EN.buzz(ok ? 40 : 15);
    reto = null; $('#reto-res').hidden = true; newReto(); paintGolpes();
  }
  $('#reto-new').addEventListener('click', newReto);
  $('#reto-si').addEventListener('click', function () { endReto(true); });
  $('#reto-no').addEventListener('click', function () { endReto(false); });
  function paintGolpes() { paintLibro(); marcador(); }

  /* =============== arranque =============== */
  paintDrills(); paintBolas(); paintVal(); paintSesiones(); gpsUi();
  G.start = function () { showTab((location.hash || '').slice(1)); };
})();
