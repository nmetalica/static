/* Qué músculos mueve cada ejercicio (rutina y golf) y cuántas series llevas por músculo.
   Solo calcula; no toca la página. Cada serie cuenta una vez en cada músculo de su ejercicio. */
(function (root) {
  'use strict';
  // En el orden en que se listan.
  var NOMBRES = { glutes: 'Glúteo', hams: 'Isquios', quads: 'Cuádriceps', calves: 'Gemelos', abs: 'Abdomen y oblicuos', lower: 'Lumbar',
    lats: 'Dorsal', traps: 'Espalda alta', chest: 'Pecho', shoulders: 'Hombro', biceps: 'Bíceps', triceps: 'Tríceps', forearms: 'Antebrazo' };
  var T = {
    goblet: 'quads glutes', legpress: 'quads glutes', zancada: 'quads glutes hams', rdl: 'hams glutes lower', deadlift: 'hams glutes lower',
    bridge1: 'glutes hams', hipthrust: 'glutes hams', plank: 'abs', row1: 'lats traps biceps', rowmachine: 'lats traps biceps',
    pushup: 'chest triceps shoulders', chestpress: 'chest triceps', shoulderpress: 'shoulders triceps', shouldermachine: 'shoulders triceps',
    dips: 'triceps', pushdown: 'triceps', curl: 'biceps', curlmachine: 'biceps', sideplank: 'abs', swing: 'glutes hams lower',
    squatjump: 'quads glutes calves', bulgara: 'quads glutes', shouldertap: 'abs shoulders', sumo: 'quads glutes', rdl1: 'hams glutes',
    rdlbar: 'hams glutes lower', hipthrust_db: 'glutes hams', plankleg: 'abs glutes', row2: 'lats traps biceps', floorpress: 'chest triceps',
    ohext: 'triceps', sidedip: 'abs', thruster: 'quads glutes shoulders', renegade: 'lats abs biceps', climber: 'abs quads',
    stepup: 'quads glutes', bridge2: 'glutes hams', pushdecl: 'chest shoulders triceps', frontraise: 'shoulders',
    g_trot: 'traps abs', g_pallof: 'abs', g_deadbug: 'abs', g_chop: 'abs shoulders', g_kneelrot: 'abs', g_9090: 'glutes',
    g_lungerot: 'quads glutes abs', g_sldl: 'hams glutes lower', g_walk: 'glutes', g_openbook: 'traps', g_er: 'shoulders',
    g_ytw: 'traps shoulders', g_pulldown: 'lats', g_wrist: 'forearms', g_prono: 'forearms', g_farmer: 'forearms traps abs',
    g_mbthrow: 'abs glutes shoulders', g_skater: 'glutes quads calves'
  };
  function of(k) { return T[k] ? T[k].split(' ') : []; }

  // Series hechas y previstas de una semana del plan. S es el guardado de la rutina; «lugarDe(sid)» dice casa o gym.
  function cuenta(plan, pre, semana, S, lugarDe) {
    var hechas = {}, previstas = {}, k;
    for (k in NOMBRES) { hechas[k] = 0; previstas[k] = 0; }
    var W = plan[semana - 1];
    W.days.forEach(function (D) {
      var sid = pre + 'w' + semana + 'd' + D.n, lugar = lugarDe(sid);
      D.ex.forEach(function (x, i) {
        var cambio = S['x:' + sid + '-e' + (i + 1) + '-' + lugar];
        var real = cambio ? cambio.replace(/!$/, '') : (lugar === 'gym' && x.gym ? x.gym.k : x.k);
        var n = 0;
        for (var j = 1; j <= x.sets; j++) if (S['c:' + sid + '-e' + (i + 1) + '-s' + j]) n++;
        of(x.k).forEach(function (m) { previstas[m] += x.sets; });
        of(T[real] ? real : x.k).forEach(function (m) { hechas[m] += n; });
      });
    });
    return { hechas: hechas, previstas: previstas };
  }

  // La última semana con alguna serie marcada (o la primera).
  function ultimaSemana(plan, pre, S) {
    var re = new RegExp('^c:' + pre + 'w(\\d+)d\\d+-e\\d+-s\\d+$'), max = 0;
    Object.keys(S).forEach(function (k) { var m = k.match(re); if (m && +m[1] <= plan.length && +m[1] > max) max = +m[1]; });
    return max || 1;
  }

  var api = { NOMBRES: NOMBRES, of: of, cuenta: cuenta, ultimaSemana: ultimaSemana };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MUSCULOS = api;
})(typeof window === 'object' ? window : null);
