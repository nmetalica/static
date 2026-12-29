/* Dónde pintar cada bola en el mapa «visto desde arriba». Solo calcula; no toca la página.
   La altura es la distancia. A los lados, la bola se inclina hacia donde más se le va ese palo
   (no se sabe cuántos metros), y si dos se pisan se separan: el lado es orientativo. */
(function (root) {
  'use strict';
  var ALTO = 460, ARRIBA = 26, ABAJO = 40;   // px del mapa
  var FILA = 26;                             // dos bolas más juntas que esto se pisan…
  var ANCHO = 27;                            // …si además están a menos de este % de ancho
  var MIN_X = 4, MAX_X = 70;                 // la etiqueta cuelga a la derecha de la bola

  function y(d, max) { return ARRIBA + (1 - d / max) * (ALTO - ARRIBA - ABAJO); }

  // bolas: [{ k, d (distancia ya en la unidad elegida), izq, der, total }]
  function mapa(bolas) {
    var lejos = bolas.reduce(function (a, b) { return Math.max(a, b.d); }, 0);
    var max = Math.max(150, Math.ceil(lejos * 1.06 / 10) * 10);   // poco hueco sobre el palo más largo
    var puestas = [];
    var items = bolas.slice().sort(function (a, b) { return b.d - a.d; }).map(function (b) {
      var lado = b.total ? (b.der - b.izq) / b.total : 0;
      var base = 40 + lado * 26, py = y(b.d, max), px = null, saltos = [0, -28, 28, -40, 40, -56, 56];
      function libre(x, yy) { return puestas.every(function (p) { return Math.abs(p.y - yy) >= FILA || Math.abs(p.x - x) >= ANCHO; }); }
      for (var vez = 0; px === null && vez < 8; vez++) {
        for (var i = 0; i < saltos.length && px === null; i++) {
          var x = Math.min(MAX_X, Math.max(MIN_X, base + saltos[i]));
          if (libre(x, py)) px = x;
        }
        if (px === null) py += FILA;          // fila llena: un poco más abajo
      }
      var it = { k: b.k, x: Math.round((px === null ? base : px) * 10) / 10, y: Math.round(py) };
      puestas.push(it);
      return it;
    });
    var arcos = [];
    for (var m = 50; m <= max; m += 50) arcos.push({ d: m, y: Math.round(y(m, max)) });
    return { max: max, alto: ALTO, items: items, arcos: arcos };
  }

  var api = { mapa: mapa };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GOLF_MAPA = api;
})(typeof window === 'object' ? window : null);
