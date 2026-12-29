/* Entreno guiado: una pantalla por ejercicio, descanso automático y cardio.
   Lee y escribe el mismo guardado que rutina.html, así que todo queda sincronizado.
   Con ?p=golf usa el plan de golf (golf-plan.js): sus series se guardan como «gw1d1…» y no hay cardio. */
(function () {
  'use strict';
  var $ = EN.$, $$ = EN.$$, esc = EN.esc, ic = EN.ic, K = EN.K.rut;
  var GOLF = /[?&]p=golf(&|$)/.test(location.search), PRE = GOLF ? 'g' : '';
  var PLAN = GOLF ? window.GOLF_PLAN : window.PLAN, FIGS = window.FIGS, CARDIO = window.CARDIO;
  var NW = PLAN.length, ND = PLAN[0].days.length, U = window.ULTIMO;
  var MARC = !GOLF, DAYCOL = ['#c73612', '#2438d8', '#7b1fa2'];   // estilo «Marcador»; el golf conserva el suyo

  /* ---------- guardado (se relee antes de escribir por si la otra página lo cambió) ---------- */
  var S = {};
  function load() { try { S = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { S = {}; } return S; }
  function mut(fn) { load(); fn(S); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  var num = function (v) { return EN.num(v); };

  /* ---------- sesión elegida ---------- */
  var sel = { w: 1, d: 1, place: 'casa' }, restSecs = 60, ei = 0, items = [], rest = null, hold = null, cv = null, t0 = 0;
  function sidOf(w, d) { return PRE + 'w' + (w || sel.w) + 'd' + (d || sel.d); }
  function dayOf(w, d) { return PLAN[w - 1].days[d - 1]; }
  function exCount(w, d) { return dayOf(w, d).ex.length; }
  function seriesTotals(w, d) {
    var tot = 0, n = 0, sid = sidOf(w, d);
    dayOf(w, d).ex.forEach(function (x, i) { for (var j = 1; j <= x.sets; j++) { tot++; if (S['c:' + sid + '-e' + (i + 1) + '-s' + j]) n++; } });
    return { n: n, tot: tot };
  }
  function isDone(w, d) { return !!S['c:' + sidOf(w, d) + '-done']; }
  function firstPending() {
    for (var w = 1; w <= NW; w++) for (var d = 1; d <= ND; d++) if (!isDone(w, d)) return { w: w, d: d };
    return { w: NW, d: ND };
  }
  function partial() { // sesión empezada y sin terminar (la última en orden)
    var r = null;
    for (var w = 1; w <= NW; w++) for (var d = 1; d <= ND; d++) { var t = seriesTotals(w, d); if (!isDone(w, d) && t.n > 0) r = { w: w, d: d, n: t.n, tot: t.tot }; }
    return r;
  }
  /* ---------- cambiar un ejercicio (máquina ocupada) ---------- */
  var seen = {};                                   // lo ya ofrecido en cada hueco, para no repetir
  function eff(x) { return sel.place === 'gym' && x.gym ? x.gym.k : x.k; }
  // Ejercicios del mismo tipo de sesión: ese día en todas las semanas. El golf suma los de la rutina.
  function pool() {
    var out = [], have = {};
    function add(x) { if (!have[x.k]) { have[x.k] = 1; out.push(x); } }
    var weeks = PLAN.map(function (W) { return W; }).sort(function (a, b) { return Math.abs(a.n - sel.w) - Math.abs(b.n - sel.w); });
    weeks.forEach(function (W) { W.days[sel.d - 1].ex.forEach(add); });
    if (GOLF) window.PLAN.forEach(function (W) {
      if (sel.d === 1) W.days.forEach(function (D) { D.ex.forEach(function (x) { if (/^(plank|plankleg|sideplank|shouldertap|climber)$/.test(x.k)) add(x); }); });
      else W.days[sel.d - 2].ex.forEach(add);      // cadera ↔ tren inferior; espalda ↔ tren superior
    });
    return out;
  }
  // Copia con las series del hueco; «free» es la versión sin máquina (la de casa: mancuernas o peso corporal).
  function copy(x, sets, free) { var r = {}, k; for (k in x) r[k] = x[k]; r.sets = sets; if (free) r.gym = null; return r; }
  function xKey(i) { return 'x:' + sidOf() + '-e' + (i + 1) + '-' + sel.place; }
  function chosen(o, i) {
    var v = S[xKey(i)]; if (!v) return o;
    var free = v.slice(-1) === '!', k = free ? v.slice(0, -1) : v, r = pool().filter(function (x) { return x.k === k; })[0];
    return r ? copy(r, o.sets, free) : o;
  }
  function candidates() {
    var used = {}, out = [];
    items.forEach(function (t, n) {
      if (t.t !== 'ex') return;
      used[eff(t.o)] = used[eff(t.x)] = 1;
      if (n !== ei) used[t.o.k] = used[t.x.k] = 1;   // en el hueco actual sí vale su versión con mancuernas
    });
    pool().forEach(function (x) {
      var both = [x];
      if (sel.place === 'gym' && x.gym && x.gym.k !== x.k) both.push(copy(x, x.sets, true));
      both.forEach(function (c) { if (!used[eff(c)]) { used[eff(c)] = 1; out.push(c); } });
    });
    return out;
  }
  function swap() {
    var all = candidates();
    if (!all.length) { toast('No quedan más ejercicios de este tipo'); return; }
    var tried = seen[ei] = seen[ei] || {}, left = all.filter(function (x) { return !tried[eff(x)]; });
    if (!left.length) { tried = seen[ei] = {}; left = all; }
    var x = left[Math.floor(Math.random() * left.length)];
    tried[eff(x)] = 1;
    setSwap(x.k + (sel.place === 'gym' && !x.gym ? '!' : ''));
    toast('Cambiado por: ' + nameOf(ei));
  }
  function setSwap(k) {
    var i = items[ei].i, o = items[ei].o;
    mut(function (S2) { if (k) S2[xKey(i)] = k; else delete S2[xKey(i)]; });
    if (hold) { clearInterval(hold.iv); hold = null; }
    items[ei] = { t: 'ex', x: chosen(o, i), o: o, i: i };
    render();
  }

  function buildItems() {
    seen = {};
    items = dayOf(sel.w, sel.d).ex.map(function (x, i) { return { t: 'ex', x: chosen(x, i), o: x, i: i }; });
    if (sel.place === 'gym' && !GOLF) items.push({ t: 'cv' });
  }
  function cid(i) { return sidOf() + '-e' + (items[i].i + 1); }
  function sDone(i, j) { return !!S['c:' + cid(i) + '-s' + j]; }
  function nextOpen(i) { var n = items[i].x.sets; for (var j = 1; j <= n; j++) if (!sDone(i, j)) return j; return 0; }
  function exDone(i) { return nextOpen(i) === 0; }
  function nameOf(i) { var it = items[i]; if (it.t === 'cv') return 'Cardio de 20 minutos'; return sel.place === 'gym' && it.x.gym ? it.x.gym.name : it.x.name; }
  function firstOpenItem() {
    for (var i = 0; i < items.length; i++) { if (items[i].t === 'ex') { if (!exDone(i)) return i; } else if (!S['c:' + sidOf() + '-cardio']) return i; }
    return items.length - 1;
  }

  /* =============== pantalla de selección =============== */
  function stored(name, re) { var v = S[name]; var m = v && String(v).match(re); return m ? +m[1] : null; }
  function paintSetup() {
    load();
    var fp = firstPending();
    if (!sel.fixed) {
      sel.w = fp.w; sel.d = fp.d;
    }
    sel.place = S['r:lugar'] === 'lg-gym' ? 'gym' : 'casa';
    restSecs = S['r:descanso'] === 'rs45' ? 45 : 60;
    $('#lg-' + sel.place).checked = true; $('#rs' + restSecs).checked = true;
    $('#o-w').innerHTML = PLAN.map(function (W) {
      var all = W.days.every(function (D) { return isDone(W.n, D.n); });
      return '<input type="radio" name="ow" id="ow' + W.n + '"' + (W.n === sel.w ? ' checked' : '') + '><label for="ow' + W.n + '"><b>S' + W.n + (all ? ' ✓' : '') + '</b><small>' + esc(W.name) + '</small></label>';
    }).join('');
    $('#o-d').innerHTML = PLAN[sel.w - 1].days.map(function (D) {
      return '<input type="radio" name="od" id="od' + D.n + '"' + (D.n === sel.d ? ' checked' : '') + '><label for="od' + D.n + '"><b>Día ' + D.n + (isDone(sel.w, D.n) ? ' ✓' : '') + '</b><small>' + esc(D.title) + '</small></label>';
    }).join('');
    $$('#o-w input').forEach(function (r) { r.addEventListener('change', function () { sel.w = +r.id.slice(2); sel.fixed = true; paintSetup(); }); });
    $$('#o-d input').forEach(function (r) { r.addEventListener('change', function () { sel.d = +r.id.slice(2); sel.fixed = true; paintSetup(); }); });
    var D = dayOf(sel.w, sel.d), mins = Math.round(D.ex.reduce(function (a, x) { return a + x.secs; }, 0) / 60);
    $('#sumline').textContent = D.title + ' · ' + D.ex.length + ' ejercicios · unos ' + mins + ' min' + (sel.place === 'gym' && !GOLF ? ' + 20 min de cardio' : '');
    if (MARC) paintHoy(D, mins);
    var p = partial(), rz = $('#resume');
    rz.hidden = !p;
    if (p) {
      $('#rs-t').textContent = 'Semana ' + p.w + ' · Día ' + p.d + ' · ' + dayOf(p.w, p.d).title;
      $('#rs-s').textContent = p.n + ' de ' + p.tot + ' series hechas';
      $('#rs-go').onclick = function () { sel.w = p.w; sel.d = p.d; sel.fixed = true; begin(); };
    }
  }
  function lastKg(x) { var e = x.kg && U.last(x, sel.place); return e && num(e.kg) != null ? EN.fmt(num(e.kg)) + ' kg' : '—'; }
  // Cartel del día y lista de ejercicios (con los cambios ya hechos y el último peso).
  function paintHoy(D, mins) {
    document.body.style.setProperty('--day', DAYCOL[sel.d - 1]);
    $('#g-intro').textContent = 'Semana ' + sel.w + ' · ' + PLAN[sel.w - 1].name;
    $('#poster').innerHTML = '<span>Día ' + sel.d + ' de ' + ND + (isDone(sel.w, sel.d) ? ' · hecho' : '') + '</span><strong>' + esc(D.sub) + '</strong><em>' + D.ex.length + ' ejercicios · unos ' + mins + ' min' + (sel.place === 'gym' ? ' + 20 de cardio' : '') + '</em>';
    $('#ledger').innerHTML = D.ex.map(function (o, i) {
      var x = chosen(o, i), name = sel.place === 'gym' && x.gym ? x.gym.name : x.name;
      return '<li><i>' + (i + 1) + '</i><span><b>' + esc(name) + '</b><small>' + x.sets + ' × ' + esc(x.reps) + (x.uni ? ' ' + esc(x.uni) : '') + '</small></span><em>' + lastKg(x) + '</em></li>';
    }).join('');
  }
  ['casa', 'gym'].forEach(function (k) { $('#lg-' + k).addEventListener('change', function () { sel.place = k; mut(function (s) { s['r:lugar'] = 'lg-' + k; }); paintSetup(); }); });
  [45, 60].forEach(function (k) { $('#rs' + k).addEventListener('change', function () { restSecs = k; mut(function (s) { s['r:descanso'] = 'rs' + k; }); }); });
  $('#start').addEventListener('click', begin);

  function begin() {
    EN.audio(); EN.lock(); EN.persist();
    mut(function (s) { if (!GOLF) { s['r:semana'] = 'wk' + sel.w; s['r:dia'] = 'dy' + sel.d; s['r:vista'] = 'vw-train'; } s['r:lugar'] = 'lg-' + sel.place; s['r:descanso'] = 'rs' + restSecs; });
    var cfg = EN.get(EN.K.cfg, {}) || {}, sid = sidOf();
    if (!(cfg.ses && cfg.ses.sid === sid && Date.now() - cfg.ses.ini < 6 * 3600 * 1000)) { cfg.ses = { sid: sid, ini: Date.now() }; EN.set(EN.K.cfg, cfg); }
    t0 = cfg.ses.ini;
    buildItems(); ei = firstOpenItem(); stopTimers();
    $('#v-setup').hidden = true; $('#v-done').hidden = true; $('#v-work').hidden = false;
    document.body.classList.toggle('gym', sel.place === 'gym');
    render();
  }

  /* =============== pantalla de entrenamiento =============== */
  function fig(k) { return FIGS[k] || ''; }
  function cueHtml(arr) {
    return '<div><b>Postura</b>' + esc(arr[0]) + '</div><div><b>Movimiento</b>' + esc(arr[1]) + '</div>';
  }
  function render() {
    var it = items[ei], n = items.length;
    $('#w-t').textContent = it.t === 'cv' ? 'Cardio' : 'Ejercicio ' + (ei + 1) + ' de ' + dayOf(sel.w, sel.d).ex.length;
    $('#w-s').textContent = 'Semana ' + sel.w + ' · Día ' + sel.d + ' · ' + dayOf(sel.w, sel.d).title;
    $('#w-prev').disabled = ei === 0; $('#w-next').disabled = ei === n - 1;
    $('#w-prog').innerHTML = items.map(function (x, i) {
      var d = x.t === 'ex' ? exDone(i) : !!S['c:' + sidOf() + '-cardio'];
      return '<i class="' + (d ? 'd' : i === ei ? (x.t === 'cv' ? 'cv' : 'c') : '') + '"></i>';
    }).join('');
    var mid = $('#w-mid');
    mid.innerHTML = it.t === 'ex' ? exHtml(it) : cardioHtml();
    mid.scrollTop = 0;
    if (it.t === 'ex') bindEx(it); else bindCardio();
    renderDock();
  }

  // El peso de un sustituto lleva su nombre, para que no cuente como peso del ejercicio original.
  function weightKey(i) { var it = items[i]; return cid(i) + '-kg-' + sel.place + (it.x !== it.o ? '~' + eff(it.x) : ''); }
  function exHtml(it) {
    var x = it.x, gym = sel.place === 'gym' && x.gym, k = gym ? x.gym.k : x.k, cue = gym && x.gym.cue ? x.gym.cue : x.cue;
    var j = nextOpen(ei), bub = '';
    for (var s = 1; s <= x.sets; s++) bub += '<button type="button" class="bub' + (sDone(ei, s) ? ' d' : s === j ? ' cur' : '') + '" data-s="' + s + '" aria-label="Serie ' + s + (sDone(ei, s) ? ', hecha' : '') + '" aria-pressed="' + (sDone(ei, s) ? 'true' : 'false') + '">' + (sDone(ei, s) ? ic('check') : s) + '</button>';
    var kg = '';
    if (x.kg) {
      var v = S['v:' + weightKey(ei)], last = U.last(x, sel.place, 'v:' + weightKey(ei)), pv = last ? num(last.kg) : null;
      kg = '<div class="kgrow"><span class="l">Peso usado</span><button type="button" class="ib" id="kg-m" aria-label="Quitar medio kilo">' + ic('minus') + '</button><input id="kg" type="text" inputmode="decimal" autocomplete="off" placeholder="' + (pv != null ? EN.fmt(pv) : '—') + '" value="' + esc(v == null ? '' : v) + '" aria-label="Peso usado en kilos"><button type="button" class="ib" id="kg-p" aria-label="Añadir medio kilo">' + ic('plus') + '</button><span class="u">kg</span>' + (pv != null ? '<div class="last"><span>Último peso: <b>' + EN.fmt(pv) + ' kg</b>' + (U.when(last) ? ' · ' + esc(U.when(last)) : '') + '</span><button type="button" class="btn sm" id="kg-u" data-kg="' + esc(last.kg) + '">Usar</button></div><span class="prev">Si te fue fácil, sube un poco.</span>' : '<span class="prev">Aún no has apuntado peso en este ejercicio.</span>') + '</div>';
    }
    var alt = x.alt ? '<details class="how2"><summary>' + ic('repeat') + esc(x.alt.t) + '</summary><div class="altx">' + fig(x.alt.k) + '<p>' + esc(x.alt.txt) + '</p></div></details>' : '';
    var top = '<div class="fcard">' + fig(k) + '<span class="no">' + (it.i + 1) + '</span></div>';
    if (MARC) {
      var reps = String(x.reps).match(/^(\d+(?:\s*\+\s*\d+)?)\s*(.*)$/) || ['', String(x.reps), ''];
      top = '<div class="arena"><div class="count"><span>Serie</span><b>' + (j || x.sets) + '</b><span>de ' + x.sets + '</span></div>' + fig(k) +
        '<div class="reps"><b' + (reps[1].length > 2 ? ' class="largo"' : '') + '>' + esc(reps[1]) + '</b><span>' + esc(reps[2] || 'reps') + '</span>' + (x.uni ? '<span>' + esc(x.uni) + '</span>' : '') + '</div><div class="flood" id="w-flood"></div></div>';
    }
    return top +
      '<div class="wh"><h2>' + esc(nameOf(ei)) + '</h2>' + (gym ? '<p class="was">En casa: ' + esc(x.name) + '</p>' : '') +
        (x !== it.o ? '<p class="was">En lugar de: ' + esc(sel.place === 'gym' && it.o.gym ? it.o.gym.name : it.o.name) + '</p>' : '') + '</div>' +
      (j ? '<div class="row"><button type="button" class="btn sm" id="sw-go">' + ic('repeat') + (sel.place === 'gym' ? '¿Ocupado? Cambiar ejercicio' : 'Cambiar ejercicio') + '</button>' +
        (x !== it.o ? '<button type="button" class="btn sm" id="sw-back">Volver al original</button>' : '') + '</div>' : '') +
      '<div class="dose"><span class="big">' + x.sets + ' × ' + esc(x.reps) + '</span>' + (x.uni ? '<span class="uni">' + esc(x.uni) + '</span>' : '') + '</div>' +
      (MARC ? '' : avisos(x, cue)) +
      (MARC ? lugarHtml() + kg + '<div class="bubs" role="group" aria-label="Series">' + bub + '</div>' : '<div class="bubs" role="group" aria-label="Series">' + bub + '</div>' + kg) +
      (MARC ? avisos(x, cue) : '') +
      '<details class="how2"><summary>' + ic('person-standing') + 'Cómo se hace</summary><div>' + cueHtml(cue) + '</div></details>' + alt;
  }
  function avisos(x, cue) {
    return (x.note ? '<p class="wnote">' + ic('zap') + '<span>' + esc(x.note) + '</span></p>' : '') +
      '<p class="imp">' + ic('triangle-alert') + '<span>' + esc(cue[2]) + '</span></p>';
  }
  // Cambiar entre casa y gimnasio sin salir del ejercicio.
  function lugarHtml() {
    return '<div class="seg" role="group" aria-label="Dónde entrenas">' + [['casa', 'En casa'], ['gym', 'Gimnasio']].map(function (p) {
      return '<input type="radio" name="wl" id="wl-' + p[0] + '"' + (sel.place === p[0] ? ' checked' : '') + '><label for="wl-' + p[0] + '">' + p[1] + '</label>';
    }).join('') + '</div>';
  }
  function setPlace(k) {
    sel.place = k; mut(function (s) { s['r:lugar'] = 'lg-' + k; });
    stopTimers(); buildItems(); ei = Math.min(ei, items.length - 1);
    document.body.classList.toggle('gym', k === 'gym');
    render();
  }
  function bindEx(it) {
    $$('#w-mid .bub').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = +b.dataset.s, was = sDone(ei, s);
        mut(function (S2) { var key = 'c:' + cid(ei) + '-s' + s; if (was) delete S2[key]; else S2[key] = 1; });
        load(); render();
      });
    });
    $$('#w-mid input[name=wl]').forEach(function (r) { r.addEventListener('change', function () { setPlace(r.id.slice(3)); }); });
    var go = $('#sw-go'), back = $('#sw-back');
    if (go) go.addEventListener('click', swap);
    if (back) back.addEventListener('click', function () { setSwap(null); });
    var inp = $('#kg');
    if (inp) {
      var key = 'v:' + weightKey(ei), x = it.x;
      var setV = function (v) { U.record(x, sel.place, key, v); mut(function (S2) { if (v === '' || v == null) delete S2[key]; else S2[key] = v; }); };
      var use = $('#kg-u');
      if (use) use.addEventListener('click', function () { inp.value = use.dataset.kg; setV(inp.value); });
      inp.addEventListener('input', function () { var c = inp.value.replace(/[^0-9.,]/g, ''); if (c !== inp.value) inp.value = c; setV(c.trim()); });
      var step = function (d) {
        var cur = num(inp.value); if (cur == null && use) cur = num(use.dataset.kg); if (cur == null) cur = d > 0 ? 4.5 : 0;
        cur = Math.max(0, Math.round((cur + d) * 2) / 2); inp.value = EN.fmt(cur); setV(inp.value);
      };
      $('#kg-m').addEventListener('click', function () { step(-.5); });
      $('#kg-p').addEventListener('click', function () { step(.5); });
    }
  }

  /* ---------- base inferior: acción principal, descanso o cuenta atrás ---------- */
  function ringDock(cls, big, label, sub, btns) {
    if (MARC && $('#w-flood')) return '<div class="rest ' + cls + '"><i class="fill" id="fl"></i><div class="tx"><b id="rl">' + label + '</b><small id="rsub">' + sub + '</small></div><b class="big" id="rt">' + big + '</b><div class="bt">' + btns + '</div></div>';
    return '<div class="rest ' + cls + '"><div class="ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="r0" cx="36" cy="36" r="32"/><circle class="r1" id="rr" cx="36" cy="36" r="32"/></svg><b id="rt">' + big + '</b></div>' +
      '<div class="tx"><b id="rl">' + label + '</b><small id="rsub">' + sub + '</small></div><div class="bt">' + btns + '</div></div>';
  }
  // Con el estilo Marcador, la cuenta atrás tapa la figura y abajo queda qué viene después.
  function clockBox(dock) {
    var f = MARC && $('#w-flood');
    if (!f) return dock;
    var it = items[ei], j = nextOpen(ei);
    dock.innerHTML = '<p class="sumline" style="text-align:center">' + (hold ? 'Serie ' + j + ' de ' + it.x.sets : j ? 'Viene la serie ' + j + ' de ' + it.x.sets : 'Ejercicio completado') + '</p>';
    return f;
  }
  function renderDock() {
    var dock = $('#w-dock'), it = items[ei];
    if (hold) { holdDock(clockBox(dock)); return; }
    if (rest) {
      clockBox(dock).innerHTML = ringDock(rest.done ? 'go2' : '', rest.done ? '¡Ya!' : EN.mmss(rest.left), rest.done ? 'A por la siguiente' : 'Descanso', esc(rest.next || ''),
        rest.done ? '' : '<button type="button" id="r-more">+15 s</button><button type="button" id="r-skip">Saltar</button>');
      paintRing();
      if (!rest.done) { $('#r-skip').addEventListener('click', function () { stopRest(); }); $('#r-more').addEventListener('click', function () { rest.end += 15000; rest.total += 15; tickRest(); }); }
      return;
    }
    if ($('#w-flood')) $('#w-flood').innerHTML = '';
    if (it.t === 'cv') { cvDock(dock); return; }
    var x = it.x, j = nextOpen(ei);
    if (!j) { dock.innerHTML = '<button type="button" class="go" id="g-main">' + (ei < items.length - 1 ? 'Siguiente ejercicio' + ic('chevron-right') : 'Terminar sesión' + ic('check')) + '</button>'; $('#g-main').addEventListener('click', function () { if (ei < items.length - 1) { ei++; render(); } else finish(); }); return; }
    if (x.hold) dock.innerHTML = '<button type="button" class="go" id="g-main">' + ic('timer') + 'Empezar ' + (x.hold >= 60 ? (x.hold / 60) + ' min' : x.hold + ' s') + ' · serie ' + j + '</button>';
    else dock.innerHTML = '<button type="button" class="go" id="g-main">' + ic('check') + 'Serie ' + j + ' hecha</button>';
    $('#g-main').addEventListener('click', function () { if (x.hold) startHold(x.hold); else markSeries(ei, nextOpen(ei)); });
  }
  function paintFill(left, total) { var f = $('#fl'); if (f) f.style.transform = 'scaleY(' + (total ? left / total : 0).toFixed(3) + ')'; }
  function paintRing() {
    if (rest) paintFill(rest.done ? 1 : rest.left, rest.done ? 1 : rest.total);
    var r = $('#rr'); if (!r || !rest) return;
    r.style.strokeDashoffset = rest.done ? 0 : (201 * rest.left / rest.total).toFixed(1);
  }

  function markSeries(i, j) {
    mut(function (S2) { S2['c:' + cid(i) + '-s' + j] = 1; });
    var x = items[i].x;
    if (exDone(i)) {
      if (i >= items.length - 1) { render(); finish(); return; }
      ei = i + 1;
      if (items[ei].t === 'cv') { render(); return; }          // antes del cardio no hace falta descanso
      startRest('Luego: ' + nameOf(ei));
    } else startRest('Siguiente: serie ' + nextOpen(i) + ' de ' + x.sets);
    render();
  }

  /* ---------- descanso ---------- */
  function startRest(next) {
    stopRest(true); EN.audio(); EN.lock();
    rest = { total: restSecs, end: Date.now() + restSecs * 1000, left: restSecs, next: next, done: false, last: null };
    rest.iv = setInterval(tickRest, 200);
  }
  function tickRest() {
    if (!rest || rest.done) return;
    var left = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
    if (left !== rest.last) {
      rest.last = left; rest.left = left;
      var t = $('#rt'); if (t) t.textContent = EN.mmss(left);
      var box = $('.rest'); if (box) box.classList.toggle('last', left <= 4 && left > 0);
      if (left <= 4 && left > 0) { EN.tone(660, .12); EN.buzz(40); }
      paintRing();
    }
    if (left <= 0) {
      clearInterval(rest.iv); rest.done = true; EN.tone(880, .18); EN.tone(1175, .3, .2); EN.buzz([250, 120, 250]);
      renderDock(); var r = rest; setTimeout(function () { if (rest === r) { rest = null; renderDock(); } }, 2500);
    }
  }
  function stopRest(silent) { if (rest) { clearInterval(rest.iv); rest = null; } if (!silent) renderDock(); }

  /* ---------- planchas y otras posturas con tiempo ---------- */
  function startHold(secs) {
    stopRest(true); EN.audio(); EN.lock();
    hold = { phase: 'prep', total: 3, end: Date.now() + 3000, secs: secs, left: 3, last: null };
    hold.iv = setInterval(tickHold, 200); renderDock();
  }
  function holdDock(dock) {
    var p = hold.phase === 'prep';
    dock.innerHTML = ringDock('', p ? hold.left : EN.mmss(hold.left), p ? 'Prepárate' : 'Mantén la posición', p ? 'Empieza en un momento' : 'Serie ' + nextOpen(ei), '<button type="button" id="h-x">Cancelar</button>');
    $('#h-x').addEventListener('click', function () { clearInterval(hold.iv); hold = null; renderDock(); });
    $('.rest').classList.remove('last'); paintHold();
  }
  function paintHold() { var r = $('#rr'); if (r && hold) r.style.strokeDashoffset = (201 * hold.left / hold.total).toFixed(1); if (hold) paintFill(hold.left, hold.total); }
  function tickHold() {
    if (!hold) return;
    var left = Math.max(0, Math.ceil((hold.end - Date.now()) / 1000));
    if (left !== hold.last) {
      hold.last = left; hold.left = left; var t = $('#rt'); if (t) t.textContent = hold.phase === 'prep' ? left : EN.mmss(left);
      var box = $('.rest'); if (box) box.classList.toggle('last', hold.phase === 'run' && left <= 4 && left > 0);
      if (left <= 4 && left > 0) { EN.tone(660, .12); EN.buzz(40); }
      paintHold();
    }
    if (left <= 0) {
      if (hold.phase === 'prep') { hold.phase = 'run'; hold.total = hold.secs; hold.end = Date.now() + hold.secs * 1000; hold.left = hold.secs; hold.last = null; EN.tone(880, .15); renderDock(); }
      else { clearInterval(hold.iv); hold = null; EN.tone(880, .18); EN.tone(1175, .3, .2); EN.buzz([250, 120, 250]); markSeries(ei, nextOpen(ei)); }
    }
  }

  /* ---------- cardio ---------- */
  function cvKey() { return S['r:cv-' + sidOf()] ? String(S['r:cv-' + sidOf()]).replace('cv-' + sidOf() + '-', '') : CARDIO[0].k; }
  function cardioHtml() {
    var cur = cvKey(), sid = sidOf(), c = CARDIO.filter(function (x) { return x.k === cur; })[0] || CARDIO[0];
    var opts = CARDIO.map(function (x) {
      return '<input type="radio" name="cvr" id="cvr-' + x.k + '"' + (x.k === c.k ? ' checked' : '') + '><label for="cvr-' + x.k + '">' + fig(x.k) + '<span>' + esc(x.name) + '</span><small>' + x.min + ' min</small></label>';
    }).join('');
    return '<div class="cv-card"><span class="eyeb">Al terminar las pesas · solo en el gimnasio</span><h2>Quemagrasas · 20 minutos</h2><p>' + esc(c.txt) + '</p><p class="imp">' + ic('info') + '<span>' + esc(c.tip) + '</span></p></div>' +
      '<div class="cvs" role="radiogroup" aria-label="Máquina">' + opts + '</div>' +
      '<div class="bigt" id="cvt" aria-live="off">' + EN.mmss(cv ? cv.left : 1200) + '</div>';
  }
  function bindCardio() {
    $$('#w-mid input[name=cvr]').forEach(function (r) {
      r.addEventListener('change', function () { var k = r.id.replace('cvr-', ''); mut(function (S2) { S2['r:cv-' + sidOf()] = 'cv-' + sidOf() + '-' + k; }); render(); });
    });
  }
  function cvDock(dock) {
    var run = cv && cv.iv, fin = cv && cv.left <= 0;
    dock.innerHTML = '<div style="display:grid;gap:8px">' + (fin ? '<button type="button" class="go" id="cv-fin">' + ic('check') + 'Terminar sesión</button>' :
      '<button type="button" class="go" id="cv-main">' + ic(run ? 'pause' : 'play') + (run ? 'Pausar' : cv && cv.left < 1200 ? 'Seguir' : 'Empezar 20:00') + '</button>' +
      '<button type="button" class="go ghost" id="cv-fin" style="min-height:48px;font-size:1rem">Ya está, terminar sesión</button>') + '</div>';
    var m = $('#cv-main'); if (m) m.addEventListener('click', function () { run ? cvPause() : cvStart(); });
    $('#cv-fin').addEventListener('click', function () { mut(function (S2) { S2['c:' + sidOf() + '-cardio'] = 1; }); cvStop(); finish(); });
  }
  function cvStart() {
    EN.audio(); EN.lock(); cv = cv || { left: 1200 }; if (cv.left <= 0) cv.left = 1200;
    cv.end = Date.now() + cv.left * 1000;
    cv.iv = setInterval(function () {
      cv.left = Math.max(0, Math.round((cv.end - Date.now()) / 1000)); var t = $('#cvt'); if (t) t.textContent = EN.mmss(cv.left);
      if (cv.left <= 0) { clearInterval(cv.iv); cv.iv = null; EN.tone(880, .25); EN.tone(1175, .4, .3); EN.buzz([300, 150, 300]); mut(function (S2) { S2['c:' + sidOf() + '-cardio'] = 1; }); renderDock(); $$('#w-prog i').forEach(function (i, k, a) { if (k === a.length - 1) i.className = 'd'; }); }
    }, 500);
    renderDock();
  }
  function cvPause() { if (cv && cv.iv) { clearInterval(cv.iv); cv.iv = null; } renderDock(); }
  function cvStop() { if (cv && cv.iv) clearInterval(cv.iv); cv = null; }

  /* ---------- fin de la sesión ---------- */
  function stopTimers() { stopRest(true); if (hold) { clearInterval(hold.iv); hold = null; } cvStop(); }
  function finish() {
    stopTimers(); EN.unlock();
    var sid = sidOf(), fin = Date.now();
    mut(function (S2) { S2['c:' + sid + '-done'] = 1; });
    var mins = Math.max(1, Math.min(180, Math.round((fin - t0) / 60000)));
    var log = EN.get(EN.K.log, []) || []; if (!Array.isArray(log)) log = [];
    if (!log.some(function (l) { return l.sid === sid && l.ini === t0; })) { log.push({ sid: sid, p: GOLF ? 'golf' : undefined, lugar: sel.place, ini: t0, fin: fin, min: mins }); EN.set(EN.K.log, log); }
    var t = seriesTotals(sel.w, sel.d), nw = 0;
    items.forEach(function (it, i) { if (it.t === 'ex' && num(S['v:' + weightKey(i)]) != null) nw++; });
    $('#v-work').hidden = true; $('#v-done').hidden = false; document.body.classList.remove('gym');
    $('#f-sub').textContent = 'Semana ' + sel.w + ' · Día ' + sel.d + ' · ' + dayOf(sel.w, sel.d).title;
    $('#f-stats').innerHTML = '<div><b>' + mins + '</b><span>minutos</span></div><div><b>' + t.n + '/' + t.tot + '</b><span>series</span></div><div><b>' + nw + '</b><span>pesos apuntados</span></div>';
    var nx = sel.d < ND ? { w: sel.w, d: sel.d + 1 } : sel.w < NW ? { w: sel.w + 1, d: 1 } : null;
    var msg = nx ? 'Siguiente: Semana ' + nx.w + ' · Día ' + nx.d + ' · ' + dayOf(nx.w, nx.d).title + '.' : GOLF ? '¡Plan de golf completado! Mide otra vez tus distancias por palo y compara.' : '¡Mes completado! Apunta tus medidas, haz las fotos y revisa el resumen para la entrenadora.';
    $('#f-next span').textContent = msg;
    $('#f-again').onclick = function () { if (nx) { sel.w = nx.w; sel.d = nx.d; sel.fixed = true; } else { location.href = GOLF ? 'golf.html#palos' : 'medidas.html'; return; } $('#v-done').hidden = true; $('#v-setup').hidden = false; paintSetup(); window.scrollTo(0, 0); };
    $('#f-again').innerHTML = nx ? ic('calendar-days') + 'Preparar la siguiente' : ic('scale') + (GOLF ? 'Ir a mis distancias' : 'Anotar medidas');
    window.scrollTo(0, 0);
  }

  /* ---------- salir y navegar ---------- */
  $('#w-x').addEventListener('click', function () { stopTimers(); EN.unlock(); $('#v-work').hidden = true; $('#v-setup').hidden = false; document.body.classList.remove('gym'); sel.fixed = true; paintSetup(); window.scrollTo(0, 0); });
  $('#w-prev').addEventListener('click', function () { if (ei > 0) { if (hold) { clearInterval(hold.iv); hold = null; } ei--; render(); } });
  $('#w-next').addEventListener('click', function () { if (ei < items.length - 1) { if (hold) { clearInterval(hold.iv); hold = null; } ei++; render(); } });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && !$('#v-work').hidden) { EN.lock(); tickRest(); tickHold(); } });

  /* =============== arranque =============== */
  if (MARC) {
    document.body.classList.add('marcador');
    $$('meta[name=theme-color]').forEach(function (m) { m.content = /dark/.test(m.media) ? '#101018' : '#fbfaf6'; });
    $('#g-h1').textContent = 'Entreno';
    var card = $('#v-setup .card'); card.classList.add('hoy');          // orden del cartel: día, semana, lugar, lista, descanso
    ['poster', 'p-d', 'p-w', 'p-l', 'ledger', 'p-r', 'sumline', 'start'].forEach(function (id) { card.appendChild($('#' + id)); });
    $('#start').textContent = 'Empezar';
    $('#m-ej').addEventListener('click', function () { var p = partial(); if (p) { sel.w = p.w; sel.d = p.d; sel.fixed = true; } begin(); });
  }
  if (GOLF) {
    document.title = 'Entreno de golf';
    document.body.classList.add('golf');
    $$('meta[name=theme-color]').forEach(function (m) { m.content = /dark/.test(m.media) ? '#07140c' : '#eaf3e0'; });
    $('#g-h1').innerHTML = window.GI('bandera', 34) + 'Gimnasio para golf';
    $('#g-intro').textContent = '8 semanas, 3 sesiones: rotación, cadera, espalda y muñecas. Marcas la serie y corre el descanso.';
    $('#g-foot').innerHTML = 'La práctica en campo y el vídeo del swing están en <a href="golf.html">Campo y Driving Range</a>.';
    $('#f-track').hidden = true; $('#f-golf').hidden = false;
    $$('a[href="./"]').forEach(function (a) { a.href = 'golf-inicio.html'; });   // «Inicio» es el de golf
  }
  load(); paintSetup();
  if (MARC && location.hash === '#ejercicio') $('#m-ej').click();       // desde la pestaña de Progreso
})();
