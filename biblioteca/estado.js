/* Lo que has hecho con tus libros, aparte de la lista original. Solo calcula; no toca la página.
   { v: 1, libros: { "7": {read, note, fecha, t} }, extras: { "xabc123": {title, author, note, read, fecha, creado, t, borrado} } }
   Cada ficha lleva la hora de su último cambio (t): al juntar dos dispositivos gana la más reciente,
   ficha a ficha. Un libro borrado se queda como marca para que no reaparezca. */
(function (root) {
  'use strict';
  var TIT = 200, AUT = 120, NOTA = 6000, MAX_EXTRAS = 1000;
  function vacio() { return { v: 1, libros: {}, extras: {} }; }
  function txt(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
  function num(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? v : 1; }
  function fecha(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; }

  // Deja solo lo que la app entiende (lo que llega de GitHub o de una copia puede venir de cualquier parte).
  function limpia(e) {
    var out = vacio(), k, x, n = 0;
    if (!e || typeof e !== 'object') return out;
    var L = e.libros && typeof e.libros === 'object' ? e.libros : {};
    for (k in L) {
      x = L[k];
      if (!/^[1-9]\d{0,3}$/.test(k) || !x || typeof x !== 'object') continue;
      out.libros[k] = { read: !!x.read, note: txt(x.note, NOTA), fecha: fecha(x.fecha), t: num(x.t) };
    }
    var E = e.extras && typeof e.extras === 'object' ? e.extras : {};
    for (k in E) {
      x = E[k];
      if (!/^x[a-z0-9]{4,24}$/.test(k) || !x || typeof x !== 'object' || n >= MAX_EXTRAS) continue;
      if (x.borrado) out.extras[k] = { borrado: true, t: num(x.t) };
      else if (txt(x.title, TIT).trim()) out.extras[k] = { title: txt(x.title, TIT).trim(), author: txt(x.author, AUT).trim(), note: txt(x.note, NOTA), read: !!x.read, fecha: fecha(x.fecha), creado: num(x.creado), t: num(x.t) };
      else continue;
      n++;
    }
    return out;
  }

  // Misma hora en los dos (datos antiguos): se queda la leída y, si empatan, la que tiene más escrito.
  function gana(a, b) {
    if (!a) return b;
    if (!b) return a;
    if (a.t !== b.t) return a.t > b.t ? a : b;
    if (!!a.borrado !== !!b.borrado) return a.borrado ? a : b;
    if (!!a.read !== !!b.read) return a.read ? a : b;
    var na = (a.note || '').length, nb = (b.note || '').length;
    if (na !== nb) return na > nb ? a : b;
    return firma(a) >= firma(b) ? a : b;
  }
  function mezcla(a, b) {
    var out = vacio();
    [a, b].forEach(function (e) {
      e = limpia(e);
      ['libros', 'extras'].forEach(function (g) { for (var k in e[g]) out[g][k] = gana(out[g][k], e[g][k]); });
    });
    return out;
  }

  // Texto estable para saber si dos estados dicen lo mismo, sin importar el orden.
  function firma(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + firma(v[k]); }).join(',') + '}';
  }
  function igual(a, b) { return firma(limpia(a)) === firma(limpia(b)); }

  // El guardado de antes (la lista entera) o una copia exportada: solo interesa lo que cambiaste.
  function migra(lista, originales) {
    var out = vacio();
    if (!Array.isArray(lista)) return out;
    originales.forEach(function (o) {
      var s = lista.filter(function (x) { return x && x.id === o.id; })[0];
      if (!s || (!!s.read === !!o.read && String(s.note || '') === String(o.note || ''))) return;
      out.libros[o.id] = { read: !!s.read, note: txt(String(s.note || ''), NOTA), fecha: '', t: 1 };
    });
    return out;
  }

  // Las fichas que se ven: tus libros (el último añadido primero) y después la lista en su orden.
  function fichas(originales, estado) {
    var mios = Object.keys(estado.extras).filter(function (k) { return !estado.extras[k].borrado; })
      .sort(function (a, b) { return estado.extras[b].creado - estado.extras[a].creado; })
      .map(function (k, i, todos) {
        var x = estado.extras[k];
        return { id: k, num: '+' + (todos.length - i), title: x.title, author: x.author, person: '', note: x.note, read: x.read, fecha: x.fecha, mio: true };
      });
    return mios.concat(originales.map(function (o) {
      var c = estado.libros[o.id];
      return { id: String(o.id), num: (o.id < 10 ? '0' : '') + o.id, title: o.title, author: o.author, person: o.person, note: c ? c.note : o.note, read: c ? c.read : o.read, fecha: c ? c.fecha : '', mio: false };
    }));
  }

  var api = { vacio: vacio, limpia: limpia, mezcla: mezcla, igual: igual, migra: migra, fichas: fichas };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ESTADO = api;
})(typeof window === 'object' ? window : null);
