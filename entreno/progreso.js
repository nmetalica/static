/* Pantalla «Progreso»: series de la semana por músculo, sobre un cuerpo de frente y de espalda. */
(function () {
  'use strict';
  var M = window.MUSCULOS;
  function $(s) { return document.querySelector(s); }
  function read(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  var golf = false, semana = 0;

  function datos() { return read('rutina-emilio-mes', {}); }
  // Casa o gimnasio: lo que dijo la sesión guiada; si no, lo último elegido.
  function lugarDe(S) {
    var log = read('entreno:log', []), por = {};
    (Array.isArray(log) ? log : []).forEach(function (l) { por[l.sid] = l.lugar; });
    return function (sid) { return por[sid] || (S['r:lugar'] === 'lg-gym' ? 'gym' : 'casa'); };
  }
  function color(n) { return n >= 9 ? 'var(--h3)' : n >= 5 ? 'var(--h2)' : n > 0 ? 'var(--h1)' : 'var(--off)'; }

  function pinta() {
    var S = datos(), plan = golf ? window.GOLF_PLAN : window.PLAN, pre = golf ? 'g' : '';
    if (!semana) semana = M.ultimaSemana(plan, pre, S);
    var c = M.cuenta(plan, pre, semana, S, lugarDe(S));
    $('#sem').innerHTML = plan.map(function (W) {
      return '<input type="radio" name="sem" id="s' + W.n + '"' + (W.n === semana ? ' checked' : '') + '><label for="s' + W.n + '">S' + W.n + '</label>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#sem input'), function (i) {
      i.addEventListener('change', function () { semana = +i.id.slice(1); pinta(); $('#s' + semana).focus(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (g) { g.style.fill = color(c.hechas[g.getAttribute('data-m')]); });
    var claves = Object.keys(M.NOMBRES).filter(function (k) { return c.previstas[k] || c.hechas[k]; });
    var max = claves.reduce(function (a, k) { return Math.max(a, c.previstas[k], c.hechas[k]); }, 1);
    claves.sort(function (a, b) { return c.previstas[b] - c.previstas[a]; });
    $('#filas').innerHTML = claves.map(function (k) {
      var h = c.hechas[k], p = c.previstas[k];
      return '<div class="mrow"><span>' + M.NOMBRES[k] + '</span><span class="track" aria-hidden="true"><i style="width:' + Math.round(p / max * 100) + '%"></i><b style="width:' + Math.round(h / max * 100) + '%;background:' + color(h) + '"></b></span><em>' + h + ' de ' + p + '</em></div>';
    }).join('');
    var hechos = claves.filter(function (k) { return c.hechas[k]; });
    $('#total').textContent = hechos.length ? hechos.map(function (k) { return M.NOMBRES[k]; }).slice(0, 4).join(' · ') : 'Semana ' + semana + ': aún no has marcado ninguna serie.';
    $('#stage').setAttribute('aria-label', 'Semana ' + semana + '. ' + (hechos.length ? 'Músculos trabajados: ' + hechos.map(function (k) { return M.NOMBRES[k] + ' ' + c.hechas[k] + ' series'; }).join(', ') : 'Sin series marcadas'));
  }

  if (Object.keys(datos()).some(function (k) { return /^c:gw\d/.test(k); })) $('#src').hidden = false;
  ['r', 'g'].forEach(function (k) { $('#src-' + k).addEventListener('change', function () { golf = k === 'g'; semana = 0; pinta(); }); });
  window.addEventListener('pageshow', pinta);      // al volver atrás, con las series nuevas
})();
