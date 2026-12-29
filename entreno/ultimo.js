/* Último peso usado en cada ejercicio. Lo usan el entreno guiado y la rutina.
   Se guarda por ejercicio y lugar ('gym:legpress') en 'entreno:ultimo'; lo apuntado antes de existir
   esto se busca en el guardado de la rutina. Necesita plan.js (y golf-plan.js para el golf). */
(function () {
  'use strict';
  var KEY = 'entreno:ultimo';
  function read(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function id(x, place) { return place + ':' + (place === 'gym' && x.gym ? x.gym.k : x.k); }

  // Lo más reciente de ese ejercicio en el guardado de la rutina, sin contar la casilla «ref».
  function history(key, ref) {
    var S = read('rutina-emilio-mes', {}), fin = {}, best = null;
    read('entreno:log', []).forEach(function (l) { fin[l.sid] = l.fin; });
    Object.keys(S).forEach(function (k) {
      var m = k.match(/^v:((g?)w(\d+)d(\d+))-e(\d+)-kg-(casa|gym)(?:~(\w+))?$/);
      if (!m || k === ref || S[k] === '') return;
      // «~clave» marca el peso de un sustituto; sin ella, el ejercicio es el del plan en ese hueco.
      if (m[7]) { if (m[6] + ':' + m[7] !== key) return; }
      else {
        var P = m[2] ? window.GOLF_PLAN : window.PLAN, W = P && P[m[3] - 1], D = W && W.days[m[4] - 1], x = D && D.ex[m[5] - 1];
        if (!x || id(x, m[6]) !== key) return;
      }
      var e = { kg: S[k], t: fin[m[1]] || 0, ord: m[3] * 10 + +m[4], ref: k };
      if (!best || e.t > best.t || (e.t === best.t && e.ord > best.ord)) best = e;
    });
    return best;
  }

  window.ULTIMO = {
    id: id,
    // Último peso de ese ejercicio, sin contar la casilla que se está rellenando ahora.
    last: function (x, place, ref) {
      var key = id(x, place), e = read(KEY, {})[key];
      if (e && e.ref === ref) e = e.prev;
      return e || history(key, ref);
    },
    // Apunta (o, si se borra la casilla, deshace) el peso escrito en «ref».
    record: function (x, place, ref, kg) {
      var key = id(x, place), all = read(KEY, {}), e = all[key];
      if (kg) {
        var prev = e && e.ref === ref ? e.prev : e || history(key, ref);
        all[key] = { kg: kg, t: Date.now(), ref: ref, prev: prev ? { kg: prev.kg, t: prev.t, ref: prev.ref, ord: prev.ord } : null };
      } else {
        if (!e || e.ref !== ref) return;
        if (e.prev) all[key] = e.prev; else delete all[key];
      }
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (x2) {}
    },
    when: function (e) {
      if (e.t) return new Date(e.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
      return e.ord ? 'semana ' + Math.floor(e.ord / 10) + ', día ' + (e.ord % 10) : '';
    }
  };

  /* ---------- rutina.html: «Último: 40 kg» bajo cada casilla de peso ---------- */
  var cells = Array.prototype.slice.call(document.querySelectorAll('input.numin[id*="-kg-"]'));
  if (!cells.length || !window.PLAN) return;
  function exOf(input) {
    var m = input.id.match(/^w(\d+)d(\d+)-e(\d+)-kg-(casa|gym)$/);
    var x = m && window.PLAN[m[1] - 1].days[m[2] - 1].ex[m[3] - 1];
    return x ? { x: x, place: m[4], ref: 'v:' + input.id } : null;
  }
  var hints = cells.map(function (input) {
    var c = exOf(input), box = input.closest('.kg');
    if (!c || !box) return null;
    var s = document.createElement('small');
    s.className = c.place === 'gym' ? 'only-gym' : 'only-casa';
    s.style.flexBasis = '100%';
    box.appendChild(s);
    return { el: s, c: c };
  }).filter(Boolean);
  function paint() {
    hints.forEach(function (h) {
      var e = window.ULTIMO.last(h.c.x, h.c.place, h.c.ref);
      h.el.textContent = e ? 'Último peso: ' + e.kg + ' kg' + (window.ULTIMO.when(e) ? ' · ' + window.ULTIMO.when(e) : '') : '';
    });
  }
  // Este aviso llega después del que guarda la rutina, así que el valor ya está guardado.
  document.addEventListener('input', function (ev) {
    var c = ev.target && ev.target.classList && ev.target.classList.contains('numin') && exOf(ev.target);
    if (!c) return;
    window.ULTIMO.record(c.x, c.place, c.ref, ev.target.value.replace(/[^0-9.,]/g, '').trim());
    paint();
  });
  paint();
})();
