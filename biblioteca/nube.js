/* Guardado en un repositorio PRIVADO de GitHub: biblioteca.json (el entreno usa el mismo cliente
   para entreno.json).
   La clave se queda en este navegador y solo se envía a api.github.com. No toca la página. */
(function (root) {
  'use strict';
  var API = 'https://api.github.com/repos/', ARCHIVO = 'biblioteca.json';

  function fallo(codigo, mensaje) { var e = new Error(mensaje); e.codigo = codigo; return e; }
  function aBase64(s) { var b = new TextEncoder().encode(s), r = '', i; for (i = 0; i < b.length; i += 8192) r += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(r); }
  function deBase64(s) { var r = atob(s.replace(/\s/g, '')), b = new Uint8Array(r.length), i; for (i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return new TextDecoder().decode(b); }

  function cliente(cfg, traer, opc) {
    var archivo = (opc && opc.archivo) || ARCHIVO, mensaje = (opc && opc.mensaje) || 'Biblioteca: guardar avance';
    traer = traer || function (u, o) { return fetch(u, o); };
    function pide(ruta, opciones) {
      var o = opciones || {};
      // GitHub deja guardar sus respuestas 60 s: hay que pedir siempre la última.
      o.cache = 'no-store';
      o.headers = { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json' };
      return traer(API + cfg.repo + ruta, o).catch(function () { throw fallo('red', 'Sin conexión con GitHub.'); }).then(function (r) {
        if (r.status === 401) throw fallo('clave', 'La clave no vale o ha caducado. Crea otra.');
        return r;
      });
    }
    function otro(r) {
      if (r.status === 403 || r.status === 429) return fallo('permiso', 'GitHub no lo permite: revisa que la clave tenga «Contents: Read and write».');
      return fallo('github', 'GitHub ha respondido ' + r.status + '.');
    }
    return {
      // El repositorio existe, la clave lo ve y es privado (si no, tus opiniones quedarían a la vista).
      comprobar: function () {
        return pide('').then(function (r) {
          if (r.status === 404) throw fallo('repo', 'No encuentro ese repositorio, o la clave no tiene acceso a él.');
          if (!r.ok) throw otro(r);
          return r.json();
        }).then(function (d) {
          if (d.private !== true) throw fallo('publico', 'Ese repositorio es público y cualquiera vería tus datos. Elige uno privado.');
          return true;
        });
      },
      // { datos, sha }. Sin archivo todavía: los dos a null.
      leer: function () {
        return pide('/contents/' + archivo).then(function (r) {
          if (r.status === 404) return { datos: null, sha: null };
          if (!r.ok) throw otro(r);
          return r.json().then(function (d) {
            var datos;
            try { if (d.encoding !== 'base64') throw 0; datos = JSON.parse(deBase64(d.content)); } catch (e) { datos = null; }
            // Nunca escribir encima de algo que no se entiende.
            if (!datos || typeof datos !== 'object' || datos.v !== 1) throw fallo('archivo', 'No entiendo el archivo ' + archivo + ' del repositorio. No lo he tocado.');
            return { datos: datos, sha: d.sha };
          });
        });
      },
      escribir: function (datos, sha) {
        var cuerpo = { message: mensaje, content: aBase64(JSON.stringify(datos, null, 1)) };
        if (sha) cuerpo.sha = sha;
        return pide('/contents/' + archivo, { method: 'PUT', body: JSON.stringify(cuerpo) }).then(function (r) {
          if (r.status === 409 || r.status === 422) throw fallo('conflicto', 'El archivo cambió mientras guardaba.');
          if (r.status === 404) throw fallo('permiso', 'La clave no puede escribir: necesita «Contents: Read and write» en ese repositorio.');
          if (!r.ok) throw otro(r);
          return true;
        });
      }
    };
  }

  // Lee lo de GitHub, lo junta con lo de este dispositivo y sube el resultado si hay algo nuevo.
  // «actual()» da el estado de ahora; «recibe(e)» lo incorpora. Devuelve true si escribió.
  function sincroniza(nube, E, actual, recibe, intentos) {
    return nube.leer().then(function (r) {
      var junto = E.mezcla(actual(), r.datos);
      recibe(junto);
      if (r.datos && E.igual(junto, r.datos)) return false;
      return nube.escribir(junto, r.sha).then(function () { return true; }, function (e) {
        if (e.codigo === 'conflicto' && (intentos || 0) < 3) return sincroniza(nube, E, actual, recibe, (intentos || 0) + 1);
        throw e;
      });
    });
  }

  var api = { cliente: cliente, sincroniza: sincroniza };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NUBE = api;
})(typeof window === 'object' ? window : null);
