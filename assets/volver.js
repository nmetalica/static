/* Pestaña discreta para volver al menú desde cualquier proyecto.
   Se añade con: <script src="../assets/volver.js" defer></script> (nuevo.py lo hace solo). */
(function () {
  if (window.__volverMenu) return; window.__volverMenu = 1;
  var s = document.currentScript, base = '../';
  try { base = new URL('../', s.src).href; } catch (e) {}
  var a = document.createElement('a');
  a.href = base; a.setAttribute('aria-label', 'Volver al menú'); a.title = 'Menú'; a.textContent = '‹';
  a.style.cssText = 'position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147483000;' +
    'width:calc(14px + env(safe-area-inset-left,0px));height:56px;padding-left:env(safe-area-inset-left,0px);' +
    'display:flex;align-items:center;justify-content:center;border-radius:0 12px 12px 0;' +
    'background:rgba(30,30,40,.5);color:#fff;font:700 20px/1 system-ui,sans-serif;text-decoration:none;' +
    'opacity:.6;-webkit-tap-highlight-color:transparent;';
  a.onfocus = a.onmouseenter = function () { a.style.opacity = '1'; };
  a.onblur = a.onmouseleave = function () { a.style.opacity = '.6'; };
  var st = document.createElement('style'); st.textContent = '@media print{a[aria-label="Volver al menú"]{display:none!important}}';
  (document.head || document.documentElement).appendChild(st);
  (document.body || document.documentElement).appendChild(a);
})();
