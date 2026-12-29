/* Iconos de golf a color. En el HTML basta <span data-gi="bola"></span>; en JS, GI('bola').
   Llevan fondo blanco (clase .gi en golf.css) para que se lean en claro y en oscuro. */
(function () {
  'use strict';
  var P = {
    bola: '<circle cx="16" cy="16" r="11" fill="#fff" stroke="#14301c" stroke-width="1.5"/><g fill="#9db3a2"><circle cx="13" cy="12" r="1.3"/><circle cx="18" cy="11" r="1.3"/><circle cx="21" cy="16" r="1.3"/><circle cx="15" cy="17" r="1.3"/><circle cx="18" cy="21" r="1.3"/><circle cx="11" cy="18" r="1.3"/></g>',
    driver: '<path d="M24 3 14 20" stroke="#5b6b60" stroke-width="2.5" fill="none"/><path d="M15 18c-8 0-12 4-11 8s14 5 16 0-1-8-5-8Z" fill="#14301c"/>',
    hierro: '<path d="M22 3 14 22" stroke="#5b6b60" stroke-width="2.5" fill="none"/><path d="M15 20 4 25c-1 4 3 5 8 3l7-5Z" fill="#8c9a91" stroke="#14301c"/>',
    putter: '<path d="M20 3v21" stroke="#5b6b60" stroke-width="2.5" fill="none"/><rect x="8" y="23" width="16" height="6" rx="2" fill="#8c9a91" stroke="#14301c"/>',
    bandera: '<ellipse cx="14" cy="27" rx="10" ry="3.5" fill="#9ed66f"/><path d="M14 27V3" stroke="#14301c" stroke-width="2" fill="none"/><path d="M15 3l13 5-13 5Z" fill="#d23a2a"/>',
    tee: '<circle cx="16" cy="9" r="7" fill="#fff" stroke="#14301c"/><path d="M9 17h14l-5 4-1 9h-2l-1-9Z" fill="#c98a4b"/>',
    green: '<path d="M3 17c0-9 9-13 17-11s11 9 8 15-12 8-18 5S3 22 3 17Z" fill="#4f9a45"/><ellipse cx="17" cy="16" rx="8" ry="6" fill="#9ed66f"/><circle cx="18" cy="16" r="2" fill="#14301c"/>',
    bunker: '<path d="M3 20c2-9 11-7 15-10s12 0 11 8-9 9-15 9S2 27 3 20Z" fill="#e6d29a" stroke="#b69c5a"/>',
    cesta: '<path d="M5 13h22l-3 16H8Z" fill="#1f6b38"/><g fill="#fff" stroke="#14301c" stroke-width=".6"><circle cx="10" cy="11" r="3.4"/><circle cx="16" cy="9" r="3.4"/><circle cx="22" cy="11" r="3.4"/></g>',
    video: '<rect x="3" y="9" width="18" height="15" rx="3" fill="#14301c"/><path d="m21 14 8-5v15l-8-5Z" fill="#d23a2a"/><circle cx="9" cy="14" r="2" fill="#9ed66f"/>'
  };
  window.GI = function (n, size) {
    var s = size || 24;
    return '<svg class="gi" width="' + s + '" height="' + s + '" viewBox="0 0 32 32" aria-hidden="true">' + (P[n] || '') + '</svg>';
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-gi]'), function (el) { el.innerHTML = window.GI(el.getAttribute('data-gi'), +el.getAttribute('data-size') || 24); });
})();
