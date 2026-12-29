/* La página del fichero: pinta las fichas y guarda cada cambio aquí y, si está conectado, en GitHub. */
(function () {
  'use strict';
  var E = window.ESTADO, N = window.NUBE, LIBROS = window.LIBROS;
  var CLAVE = 'biblioteca-v2', ANTIGUA = 'reto-lectura-2017-v1', CLAVE_NUBE = 'biblioteca-nube-v1';
  function $(id) { return document.getElementById(id); }
  function el(tag, texto, clase) { var e = document.createElement(tag); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; }
  function boton(texto, clase, al) { var b = el('button', texto, clase); b.type = 'button'; b.addEventListener('click', al); return b; }
  function lee(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function bonita(f) { if (!f) return ''; var p = f.split('-'); return +p[2] + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][p[1] - 1] + ' ' + p[0]; }
  function plano(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /* ---------- estado en este dispositivo ---------- */
  var estado = E.limpia(lee(CLAVE));
  if (!lee(CLAVE)) estado = E.migra(lee(ANTIGUA), LIBROS);      // lo que ya tenías marcado
  function guardaAqui() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); $('aviso').textContent = ''; }
    catch (e) { $('aviso').textContent = 'Este navegador no deja guardar. Exporta una copia para no perder los cambios.'; }
  }
  function cambia() { guardaAqui(); pintaContador(); programa(); }

  function ficha(id) { return E.fichas(LIBROS, estado).filter(function (f) { return f.id === id; })[0]; }
  // Guarda un cambio en una ficha con la hora de ahora.
  function apunta(id, cambios) {
    var f = ficha(id);
    if (!f) return;
    var x = { title: f.title, author: f.author, note: f.note, read: f.read, fecha: f.fecha };
    for (var k in cambios) x[k] = cambios[k];
    if (f.mio) { x.creado = estado.extras[id].creado; x.t = Date.now(); estado.extras[id] = x; }
    else estado.libros[id] = { read: x.read, note: x.note, fecha: x.fecha, t: Date.now() };
    cambia();
  }

  /* ---------- fichas ---------- */
  var filtro = 'todos', abiertas = {}, editando = {}, cae = null, pendiente = false;
  function pintaContador() {
    var F = E.fichas(LIBROS, estado), n = F.filter(function (f) { return f.read; }).length;
    $('hechas').textContent = n; $('total').textContent = F.length;
    var t = $('taladros');
    t.textContent = '';
    F.slice().sort(function (a, b) { return a.mio - b.mio || (parseInt(a.num.replace('+', ''), 10) - parseInt(b.num.replace('+', ''), 10)); })
      .forEach(function (f) { t.appendChild(el('i', '', f.read ? 'on' : '')); });
  }
  function visible(f, q) {
    if (filtro === 'leidos' && !f.read) return false;
    if (filtro === 'pendientes' && f.read) return false;
    if (filtro === 'mios' && !f.mio) return false;
    return !q || plano(f.title + ' ' + f.author + ' ' + f.person).indexOf(q) > -1;
  }
  // El cuadro de la opinión crece con lo escrito, sin barras de desplazamiento dentro.
  function crece(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; }
  function ajusta(donde) { Array.prototype.forEach.call(donde.querySelectorAll('.dorso textarea'), crece); }
  function tarjeta(f) {
    var a = el('article', '', 'ficha'), cara = boton('', 'cara', function () { if (abiertas[f.id]) { delete abiertas[f.id]; delete editando[f.id]; } else abiertas[f.id] = 1; repinta(f.id); });
    a.id = 'f-' + f.id;
    cara.setAttribute('aria-expanded', abiertas[f.id] ? 'true' : 'false');
    var t = el('span', '', 'tit');
    t.appendChild(el('b', f.title)); t.appendChild(el('small', f.author || 'Autor sin apuntar'));
    cara.appendChild(el('span', f.num, 'num')); cara.appendChild(t);
    if (f.read) cara.appendChild(el('span', 'Leído. ', 'sr'));
    a.appendChild(cara);
    if (f.read) {
      var s = el('div', '', 'sello' + (cae === f.id ? ' cae' : ''));
      s.setAttribute('aria-hidden', 'true');
      s.appendChild(el('b', 'LEÍDO')); if (f.fecha) s.appendChild(el('span', bonita(f.fecha)));
      a.appendChild(s);
    }
    if (abiertas[f.id]) a.appendChild(dorso(f));
    return a;
  }
  function campo(etiqueta, valor, max, al) {
    var l = el('label', etiqueta), i = el('input');
    i.type = 'text'; i.value = valor; i.maxLength = max;
    i.addEventListener('change', function () { al(i.value.trim()); });
    l.appendChild(i); return l;
  }
  function dorso(f) {
    var d = el('div', '', 'dorso');
    var rec = el('p', f.mio ? 'Añadido por ti' : 'Recomendado por: ', 'rec');
    if (!f.mio) rec.appendChild(el('b', f.person));
    d.appendChild(rec);
    if (editando[f.id]) {
      d.appendChild(campo('Nombre del libro', f.title, 200, function (v) { if (v) apunta(f.id, { title: v }); }));
      d.appendChild(campo('Autor', f.author, 120, function (v) { apunta(f.id, { author: v }); }));
    }
    var l = el('label', 'Mi opinión'), t = el('textarea');
    t.value = f.note; t.maxLength = 6000; t.placeholder = 'Anota aquí qué te pareció…';
    t.addEventListener('input', function () { crece(t); apunta(f.id, { note: t.value }); });
    l.appendChild(t); d.appendChild(l);
    var b = el('div', '', 'botones');
    b.appendChild(boton(f.read ? 'Quitar el sello' : 'Sellar como leído', f.read ? '' : 'pri', function () {
      cae = f.read ? null : f.id;
      apunta(f.id, { read: !f.read, fecha: f.read ? '' : hoy() });
      repinta(f.id); cae = null;
    }));
    if (f.mio) {
      b.appendChild(boton(editando[f.id] ? 'Listo' : 'Editar', '', function () { if (editando[f.id]) delete editando[f.id]; else editando[f.id] = 1; repinta(f.id); }));
      b.appendChild(boton('Borrar ficha', 'borrar', function () {
        if (!confirm('¿Borrar «' + f.title + '» y tu opinión?')) return;
        estado.extras[f.id] = { borrado: true, t: Date.now() };
        delete abiertas[f.id]; cambia(); pinta();
      }));
    }
    d.appendChild(b);
    return d;
  }
  function pinta() {
    pendiente = false;
    var q = plano($('buscar').value), F = E.fichas(LIBROS, estado), ver = F.filter(function (f) { return visible(f, q); }), c = $('cajon'), grupo = null;
    var hayMios = F.some(function (f) { return f.mio; });
    c.textContent = '';
    ver.forEach(function (f) {
      var g = f.mio ? 'Tus libros' : 'La lista';
      if (hayMios && g !== grupo) { grupo = g; c.appendChild(el('h2', g, 'grupo')); }
      c.appendChild(tarjeta(f));
    });
    if (!ver.length) c.appendChild(el('p', filtro === 'mios' && !q ? 'Todavía no has añadido ningún libro. Usa «+ Añadir un libro».' : 'No hay fichas con ese filtro.', 'vacio'));
    $('cuenta').textContent = ver.length + (ver.length === 1 ? ' ficha' : ' fichas');
    ajusta(c);
    pintaContador();
  }
  // Repinta solo una ficha, para no mover la pantalla.
  function repinta(id) {
    var vieja = $('f-' + id), f = ficha(id);
    if (!vieja || !f) { pinta(); return; }
    var foco = vieja.contains(document.activeElement);
    var nueva = tarjeta(f);
    vieja.parentNode.replaceChild(nueva, vieja);
    ajusta(nueva);
    if (foco) nueva.querySelector('.cara').focus();
    pintaContador();
  }

  /* ---------- añadir un libro ---------- */
  function alta(abrir) { $('alta').hidden = !abrir; $('nuevo').setAttribute('aria-expanded', abrir ? 'true' : 'false'); if (abrir) $('a-titulo').focus(); }
  $('nuevo').addEventListener('click', function () { alta($('alta').hidden); });
  $('a-no').addEventListener('click', function () { $('f-alta').reset(); alta(false); });
  $('f-alta').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var titulo = $('a-titulo').value.trim();
    if (!titulo) { $('a-titulo').focus(); return; }
    var id = 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ahora = Date.now(), leido = $('a-leido').checked;
    estado.extras[id] = { title: titulo, author: $('a-autor').value.trim(), note: $('a-nota').value.trim(), read: leido, fecha: leido ? hoy() : '', creado: ahora, t: ahora };
    abiertas[id] = 1; cae = leido ? id : null;
    $('f-alta').reset(); alta(false); $('buscar').value = ''; elige('todos');
    cambia(); cae = null;
    $('f-' + id).scrollIntoView({ block: 'center' });
    $('f-' + id).querySelector('.cara').focus({ preventScroll: true });
  });

  /* ---------- filtros ---------- */
  function elige(f) {
    filtro = f;
    Array.prototype.forEach.call(document.querySelectorAll('[data-f]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === f ? 'true' : 'false'); });
    pinta();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-f]'), function (b) { b.addEventListener('click', function () { elige(b.getAttribute('data-f')); }); });
  $('buscar').addEventListener('input', pinta);

  /* ---------- GitHub ---------- */
  var cfg = lee(CLAVE_NUBE), reloj = null, enCurso = false, otraVez = false, ultima = '';
  function chip(e, texto) { $('chip').setAttribute('data-e', e); $('chip-t').textContent = texto; }
  function pintaNube() {
    $('nube-no').hidden = !!cfg; $('nube-si').hidden = !cfg;
    if (!cfg) { chip('local', 'Solo en este dispositivo'); return; }
    $('nube-repo').textContent = cfg.repo;
    $('nube-hora').textContent = ultima ? 'Última vez que se guardó: ' + ultima : '';
  }
  function recibe(junto) {
    var antes = estado;
    estado = E.mezcla(estado, junto);          // por si has escrito algo mientras tanto
    if (E.igual(antes, estado)) return;
    guardaAqui();
    // Han llegado cambios de otro dispositivo: repintar sin quitarte el teclado.
    var a = document.activeElement;
    if (a && $('cajon').contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) { pendiente = true; pintaContador(); } else pinta();
  }
  function sincroniza(manual) {
    clearTimeout(reloj); reloj = null;
    if (!cfg) return;
    if (enCurso) { otraVez = true; return; }
    enCurso = true;
    var usada = cfg;
    chip('guardando', 'Guardando…');
    N.sincroniza(N.cliente(usada), E, function () { return estado; }, recibe).then(function () {
      if (cfg !== usada) return;
      var d = new Date(); ultima = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
      $('nube-error').textContent = '';
      chip('ok', 'Guardado online'); pintaNube();
    }, function (e) {
      if (cfg !== usada) return;
      if (e.codigo === 'red') { chip('red', 'Sin conexión: se guardará después'); if (manual) $('nube-error').textContent = e.message; return; }
      chip('error', 'No se ha guardado online'); $('nube-error').textContent = e.message || 'No se ha podido guardar.';
    }).then(function () {
      enCurso = false;
      if (otraVez) { otraVez = false; sincroniza(); }
    });
  }
  // Espera a que dejes de escribir para no guardar letra a letra.
  function programa() {
    if (!cfg) return;
    clearTimeout(reloj);
    chip('guardando', 'Guardando…');
    reloj = setTimeout(sincroniza, 3000);
  }
  function panel(abrir) { $('nube').hidden = !abrir; $('chip').setAttribute('aria-expanded', abrir ? 'true' : 'false'); }
  $('chip').addEventListener('click', function () { panel($('nube').hidden); if (!$('nube').hidden) $('nube').scrollIntoView({ block: 'nearest' }); });
  $('f-nube').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var repo = $('repo').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''), token = $('token').value.trim(), b = $('f-nube').querySelector('button');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { $('nube-error').textContent = 'Escribe el repositorio como usuario/nombre.'; return; }
    if (!/^[\x21-\x7e]+$/.test(token)) { $('nube-error').textContent = 'Pega la clave tal como la da GitHub.'; return; }
    $('nube-error').textContent = ''; b.disabled = true; chip('guardando', 'Conectando…');
    var nueva = { repo: repo, token: token };
    N.cliente(nueva).comprobar().then(function () {
      cfg = nueva;
      try { localStorage.setItem(CLAVE_NUBE, JSON.stringify(cfg)); } catch (e) {}
      $('token').value = '';
      pintaNube(); sincroniza(true);
    }, function (e) {
      chip('local', 'Solo en este dispositivo'); $('nube-error').textContent = e.message;
    }).then(function () { b.disabled = false; });
  });
  $('ahora').addEventListener('click', function () { sincroniza(true); });
  $('salir').addEventListener('click', function () {
    if (!confirm('¿Desconectar este dispositivo? El entreno usa la misma clave y también dejará de guardar online. Tus datos siguen aquí y en el repositorio.')) return;
    clearTimeout(reloj); cfg = null; ultima = '';
    try { localStorage.removeItem(CLAVE_NUBE); } catch (e) {}
    $('nube-error').textContent = ''; pintaNube();
  });

  // Al volver a la página o recuperar la red, se trae lo de otros dispositivos.
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' || reloj) sincroniza(); });
  window.addEventListener('online', function () { sincroniza(); });
  $('cajon').addEventListener('focusout', function () { if (pendiente) setTimeout(function () { if (pendiente) pinta(); }, 200); });

  /* ---------- copia de seguridad ---------- */
  $('exportar').addEventListener('click', function () {
    var u = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' })), a = el('a');
    a.href = u; a.download = 'mi-reto-lectura-copia.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  });
  $('importar').addEventListener('click', function () { $('archivo').click(); });
  $('archivo').addEventListener('change', function () {
    var f = $('archivo').files[0];
    if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t), otro = Array.isArray(d) ? E.migra(d, LIBROS) : d && d.v === 1 ? E.limpia(d) : null;
      if (!otro) throw 0;
      if (!confirm('¿Añadir lo de esta copia? Donde haya diferencias, gana la copia.')) return;
      var ahora = Date.now();
      ['libros', 'extras'].forEach(function (g) { for (var k in otro[g]) { otro[g][k].t = ahora; estado[g][k] = otro[g][k]; } });
      cambia(); pinta();
    }).catch(function () { $('aviso').textContent = 'No se pudo importar la copia.'; }).then(function () { $('archivo').value = ''; });
  });

  pinta(); pintaNube(); sincroniza();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
