/* Guardado online del entreno y el golf: «entreno.json» en el mismo repositorio privado que la biblioteca.
   Mezcla a tres bandas: lo que había en GitHub la última vez («base»), lo de este dispositivo y lo de GitHub
   ahora. Así un borrado llega a los demás y ningún dispositivo pisa lo que otro ha añadido.
   Necesita ../biblioteca/nube.js. No depende de store.js (rutina y comidas no lo cargan). */
(function (root) {
  'use strict';
  function porId(x) { return x.id || canon(x); }
  // Solo se sube esto. No van la clave, el PIN del puente de GolfKit, sus análisis, los vídeos ni las fotos.
  var ALMACENES = {
    'rutina-emilio-mes': { tipo: 'obj', fuera: /^r:/ },        // «r:» es la semana y la vista que tienes abiertas
    'pc-off-checks': { tipo: 'obj' },
    'entreno:med': { tipo: 'obj' },
    'entreno:perfil': { tipo: 'obj' },
    'entreno:notas': { tipo: 'obj' },
    'entreno:ultimo': { tipo: 'obj', reciente: 't' },
    'entreno:log': { tipo: 'lista', id: function (x) { return x.sid + '|' + x.ini; }, orden: 'ini' },
    'entreno:golf:tiros': { tipo: 'lista', id: porId, orden: 'ts' },
    'entreno:golf:sesiones': { tipo: 'lista', id: porId, orden: 'ts' },
    'entreno:golf:golpes': { tipo: 'lista', id: porId, orden: 'ts' },
    'entreno:golf:bolsa': { tipo: 'uno' },
    'entreno:golf:cfg': { tipo: 'obj' }
  };
  var BASE = 'entreno-nube-base';   // sin «entreno:» para que no entre en las copias de seguridad

  function fallo(codigo, mensaje) { var e = new Error(mensaje); e.codigo = codigo; return e; }
  function esObjeto(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function canon(v) {
    if (v === undefined) return '';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  function igual(a, b) { return canon(a) === canon(b); }
  function de(o, k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; }

  // Lo de este dispositivo como { almacén: { elemento: valor } }.
  function plano(lee) {
    var out = {};
    Object.keys(ALMACENES).forEach(function (k) {
      var def = ALMACENES[k], txt = lee(k), v, m = {};
      if (txt == null) return;
      // Si algo no se entiende se para todo: tomarlo por vacío borraría la copia de GitHub.
      var roto = fallo('local', 'Hay un dato de este móvil que no se puede leer (' + k + '). No he tocado nada.');
      try { v = JSON.parse(txt); } catch (e) { throw roto; }
      if (v === null) return;
      if (def.tipo === 'uno') m[''] = v;
      else if (def.tipo === 'lista') {
        if (!Array.isArray(v)) throw roto;
        v.forEach(function (x) { if (esObjeto(x)) m[def.id(x)] = x; });
      } else {
        if (!esObjeto(v)) throw roto;
        Object.keys(v).forEach(function (i) { if (i !== '__proto__' && !(def.fuera && def.fuera.test(i))) m[i] = v[i]; });
      }
      if (Object.keys(m).length) out[k] = m;
    });
    return out;
  }

  // Cambiado en los dos sitios: entre borrar y editar gana editar; si no, lo más reciente o lo de aquí.
  function choque(def, aqui, alli) {
    if (aqui === undefined) return alli;
    if (alli === undefined) return aqui;
    if (def.reciente && ((alli && alli[def.reciente]) || 0) > ((aqui && aqui[def.reciente]) || 0)) return alli;
    return aqui;
  }
  function mezcla(base, local, remoto) {
    var out = {};
    Object.keys(ALMACENES).forEach(function (k) {
      var b = base[k] || {}, l = local[k] || {}, r = remoto[k] || {}, m = {}, ids = {};
      [b, l, r].forEach(function (o) { Object.keys(o).forEach(function (i) { if (i !== '__proto__') ids[i] = 1; }); });
      Object.keys(ids).forEach(function (i) {
        var antes = de(b, i), aqui = de(l, i), alli = de(r, i), v;
        if (igual(aqui, alli)) v = aqui;
        else if (igual(aqui, antes)) v = alli;       // aquí no se ha tocado: vale lo de GitHub
        else if (igual(alli, antes)) v = aqui;       // en GitHub no se ha tocado: vale lo de aquí
        else v = choque(ALMACENES[k], aqui, alli);
        if (v !== undefined) m[i] = v;
      });
      if (Object.keys(m).length) out[k] = m;
    });
    return out;
  }

  // Escribe en este dispositivo lo que haya cambiado. Devuelve cuántos almacenes ha tocado.
  function aplica(junto, local, alm) {
    var n = 0;
    Object.keys(ALMACENES).forEach(function (k) {
      var def = ALMACENES[k], nuevo = junto[k] || {}, v;
      if (igual(nuevo, local[k] || {})) return;
      if (def.tipo === 'uno') v = nuevo[''];
      else if (def.tipo === 'lista') {
        v = Object.keys(nuevo).map(function (i) { return nuevo[i]; }).filter(esObjeto)
          .sort(function (a, b) { return (a[def.orden] || 0) - (b[def.orden] || 0); });
      } else {
        v = {};
        if (def.fuera) {                               // lo que no se sube se queda como estaba
          var antes = JSON.parse(alm.lee(k) || '{}') || {};
          Object.keys(antes).forEach(function (i) { if (def.fuera.test(i)) v[i] = antes[i]; });
        }
        Object.keys(nuevo).forEach(function (i) { v[i] = nuevo[i]; });
      }
      alm.guarda(k, v === undefined ? null : JSON.stringify(v));
      n++;
    });
    return n;
  }

  function limpia(datos) {
    var out = {};
    if (!esObjeto(datos)) return out;
    Object.keys(ALMACENES).forEach(function (k) { if (esObjeto(datos[k]) && Object.keys(datos[k]).length) out[k] = datos[k]; });
    return out;
  }

  // «alm» es { lee(k), guarda(k, texto|null) }. La base es siempre lo último CONFIRMADO en GitHub.
  function sincroniza(nube, alm, repo, intentos) {
    return nube.leer().then(function (r) {
      var remoto = r.datos ? limpia(r.datos.datos) : {};
      var id = (r.datos && r.datos.id) || Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      var local = plano(alm.lee), base = {}, guardada = null;
      try { guardada = JSON.parse(alm.lee(BASE) || 'null'); } catch (e) {}
      // Base de otro repositorio o de un archivo borrado: se suma todo, sin borrar nada.
      if (r.datos && guardada && guardada.repo === repo && guardada.id === id) base = limpia(guardada.datos);
      var junto = mezcla(base, local, remoto), traidos;
      function apunta(datos) {
        try { alm.guarda(BASE, JSON.stringify({ repo: repo, id: id, datos: datos })); } catch (e) { alm.guarda(BASE, null); }
      }
      try { traidos = aplica(junto, local, alm); } catch (e) {
        alm.guarda(BASE, null);
        throw fallo('lleno', 'No cabe en este móvil lo que viene de GitHub.');
      }
      if (r.datos) apunta(remoto);
      if (r.datos && igual(junto, remoto)) return { traidos: traidos, junto: junto };
      return nube.escribir({ v: 1, id: id, datos: junto }, r.sha).then(function () {
        apunta(junto);
        return { traidos: traidos, junto: junto };
      }, function (e) {
        if (e.codigo !== 'conflicto' || (intentos || 0) >= 3) throw e;
        return sincroniza(nube, alm, repo, (intentos || 0) + 1).then(function (x) { x.traidos += traidos; return x; });
      });
    });
  }

  var puro = { ALMACENES: ALMACENES, BASE: BASE, plano: plano, mezcla: mezcla, sincroniza: sincroniza, canon: canon };
  if (typeof module === 'object' && module.exports) module.exports = puro;
  if (!root) return;

  /* =============== en el navegador =============== */
  var CFG = 'biblioteca-nube-v1', HECHO = 'entreno-nube-ok';       // la clave es la misma que la de la biblioteca
  var alm = {
    lee: function (k) { return localStorage.getItem(k); },
    guarda: function (k, t) { if (t === null) localStorage.removeItem(k); else localStorage.setItem(k, t); }
  };
  var estado = { e: 'sin' }, oyentes = [], enCurso = null, visto = null, parado = false, tocado = false, intento = 0;

  function cfg() {
    try { var c = JSON.parse(localStorage.getItem(CFG) || 'null'); return c && c.repo && c.token ? c : null; } catch (e) { return null; }
  }
  function cliente(c) { return root.NUBE.cliente(c, null, { archivo: 'entreno.json', mensaje: 'Entreno: guardar avance' }); }
  function firma() { try { return canon(plano(alm.lee)); } catch (e) { return 'mal'; } }
  function avisa(e) { estado = e; oyentes.forEach(function (f) { f(e); }); }

  function ahora() {
    var c = cfg();
    if (!c) { avisa({ e: 'sin' }); return Promise.resolve(); }
    if (enCurso) return enCurso;
    intento = Date.now(); parado = false;
    avisa({ e: 'guardando' });
    enCurso = sincroniza(cliente(c), alm, c.repo).then(function (x) {
      var actual = cfg();
      if (!actual || actual.repo !== c.repo) return;                // desconectado mientras tanto
      visto = canon(x.junto);                                      // lo escrito durante el envío sale en la vuelta siguiente
      try { localStorage.setItem(HECHO, String(Date.now())); } catch (e) {}
      avisa({ e: 'ok', t: Date.now() });
      if (x.traidos) llegan();
    }, function (e) {
      if (e.codigo !== 'red' && e.codigo !== 'conflicto') parado = true;   // no insistir con una clave mala
      avisa({ e: e.codigo === 'red' ? 'red' : 'error', msg: e.message || 'No se ha podido guardar.' });
    }).then(function () { enCurso = null; });
    return enCurso;
  }

  // Han llegado datos de otro dispositivo: la página se recarga si aún no has tocado nada; si no, avisa.
  function llegan() {
    var K = 'entreno-nube-recarga', ultima = 0;
    try { ultima = +sessionStorage.getItem(K) || 0; } catch (e) {}
    if (!tocado && Date.now() - ultima > 30000) {
      try { sessionStorage.setItem(K, String(Date.now())); location.reload(); return; } catch (e) {}
    }
    if (document.getElementById('nube-nuevo')) return;
    var b = document.createElement('button');
    b.id = 'nube-nuevo'; b.type = 'button'; b.textContent = 'Hay datos de otro dispositivo · Actualizar';
    b.style.cssText = 'position:fixed;z-index:999;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));min-height:44px;padding:0 18px;border:0;border-radius:999px;background:#14361b;color:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35);white-space:nowrap';
    b.addEventListener('click', function () { location.reload(); });
    document.body.appendChild(b);
  }

  root.ENTRENO_NUBE = {
    cfg: cfg,
    estado: function () { return estado; },
    hecho: function () { try { return +localStorage.getItem(HECHO) || 0; } catch (e) { return 0; } },
    alCambiar: function (f) { oyentes.push(f); f(estado); },
    ahora: ahora,
    conectar: function (repo, token) {
      var nueva = { repo: repo, token: token };
      return cliente(nueva).comprobar().then(function () {
        localStorage.setItem(CFG, JSON.stringify(nueva));
        localStorage.removeItem(BASE);
        visto = null;
        return ahora();
      });
    },
    desconectar: function () {
      [CFG, BASE, HECHO].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      avisa({ e: 'sin' });
    }
  };

  ['pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, function () { tocado = true; }, true); });
  // Cada pocos segundos se mira si has apuntado algo nuevo.
  setInterval(function () {
    if (document.visibilityState !== 'visible' || parado || enCurso || !cfg()) return;
    if (estado.e === 'red' || firma() !== visto) ahora();
  }, 8000);
  document.addEventListener('visibilitychange', function () {
    if (!cfg()) return;
    if (document.visibilityState === 'visible' ? Date.now() - intento > 5000 : firma() !== visto) ahora();
  });
  window.addEventListener('online', function () { if (cfg()) ahora(); });
  if (cfg()) ahora();
})(typeof window === 'object' ? window : null);
