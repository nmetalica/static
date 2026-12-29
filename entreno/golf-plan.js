/* Plan de gimnasio para golf: 8 semanas × 3 sesiones, con sus figuras.
   Lo usa guiado.html?p=golf (mismo formato que plan.js). Las series se guardan con el prefijo «g»
   (gw1d1…), así que no se mezclan con la rutina. */
(function () {
  'use strict';

  /* =============== figuras =============== */
  // Cada postura: h cabeza, n cuello, p cadera, e/m codo y mano, k/f rodilla y pie (con 2 = lado de atrás).
  var BONES = [['torso', 'n', 'p'], ['arm', 'n', 'e'], ['fore', 'e', 'm'], ['thigh', 'p', 'k'], ['shin', 'k', 'f']];
  function pt(P, j) { return P[j] || P[j.replace('2', '')]; }
  function anim(attr, a, b, mov) {
    if (!mov || a === b) return '';
    return '<animate attributeName="' + attr + '" dur="2.8s" repeatCount="indefinite" values="' + a + ';' + b + ';' + a + '"/>';
  }
  function line(A, B, j1, j2, cls, mov) {
    var a1 = pt(A, j1), a2 = pt(A, j2), b1 = pt(B, j1), b2 = pt(B, j2);
    return '<line x1="' + a1[0] + '" y1="' + a1[1] + '" x2="' + a2[0] + '" y2="' + a2[1] + '" class="' + cls + '">' +
      anim('x1', a1[0], b1[0], mov) + anim('y1', a1[1], b1[1], mov) + anim('x2', a2[0], b2[0], mov) + anim('y2', a2[1], b2[1], mov) + '</line>';
  }
  function blob(A, B, j, r, cls, mov, dx, dy) {
    var a = pt(A, j), b = pt(B, j), x = dx || 0, y = dy || 0;
    return '<circle cx="' + (a[0] + x) + '" cy="' + (a[1] + y) + '" r="' + r + '" class="' + cls + '">' + anim('cx', a[0] + x, b[0] + x, mov) + anim('cy', a[1] + y, b[1] + y, mov) + '</circle>';
  }
  function frame(A, B, o, mov) {
    var s = '<line x1="4" y1="91" x2="116" y2="91" class="fl"/>', wk = o.wk || [];
    (o.fixed || []).forEach(function (r) { s += '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="2" class="eq"/>'; });
    BONES.slice(1).forEach(function (b) {                        // extremidades de atrás
      var j1 = b[1] === 'n' || b[1] === 'p' ? b[1] : b[1] + '2', j2 = b[2] + '2';
      if (A[j2]) s += line(A, B, j1, j2, 'lf' + (wk.indexOf(b[0] + '2') > -1 ? ' wk' : ''), mov);
    });
    BONES.forEach(function (b) { if (pt(A, b[2])) s += line(A, B, b[1], b[2], 'ln' + (wk.indexOf(b[0]) > -1 ? ' wk' : ''), mov); });
    s += blob(A, B, 'h', 6.5, 'hd', mov);
    (o.band || []).forEach(function (t) {                        // [punto fijo o articulación, articulación]
      var from = t[0], to = t[1], a0, b0;
      if (typeof from === 'string') { a0 = pt(A, from); b0 = pt(B, from); } else { a0 = b0 = from; }
      var a1 = pt(A, to), b1 = pt(B, to);
      s += '<line x1="' + a0[0] + '" y1="' + a0[1] + '" x2="' + a1[0] + '" y2="' + a1[1] + '" class="eqs" stroke-dasharray="3 2">' +
        anim('x1', a0[0], b0[0], mov) + anim('y1', a0[1], b0[1], mov) + anim('x2', a1[0], b1[0], mov) + anim('y2', a1[1], b1[1], mov) + '</line>';
    });
    (o.db || []).forEach(function (j) { s += blob(A, B, j, 3.6, 'pp', mov); });
    (o.ball || []).forEach(function (j) { s += blob(A, B, j, 6, 'pp', mov); });
    return s;
  }
  function svg(label, A, B, o) {
    function one(P, Q, mov) { return '<svg viewBox="0 0 120 100" class="fig" role="img" aria-label="' + label + '">' + frame(P, Q, o, mov) + '</svg>'; }
    return '<span class="figbox"><span class="fa">' + one(A, B, true) + '</span><span class="fs">' + one(B, B, false) + '</span></span>';
  }
  function J(base, over) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in over) r[k] = over[k]; return r; }

  var F = window.FIGS = window.FIGS || {};
  // cuadrupedia con giro del pecho
  var q = { h: [28, 40], n: [37, 48], p: [74, 52], e: [38, 66], m: [38, 87], k: [76, 87], f: [98, 87], e2: [44, 68], m2: [46, 87], k2: [82, 87], f2: [104, 87] };
  F.g_trot = svg('Rotación torácica en cuadrupedia', J(q, { e: [46, 62], m: [34, 45] }), J(q, { e: [30, 28], m: [28, 42], h: [31, 34] }), { wk: ['torso', 'arm'] });
  // press Pallof (de frente: las manos se alejan del pecho)
  var st = { h: [60, 22], n: [60, 32], p: [60, 58], k: [69, 74], f: [74, 90], k2: [51, 74], f2: [46, 90] };
  F.g_pallof = svg('Press Pallof', J(st, { e: [72, 48], m: [62, 44], e2: [52, 50], m2: [62, 44] }), J(st, { e: [74, 42], m: [86, 40], e2: [72, 42], m2: [86, 40] }),
    { wk: ['torso'], fixed: [[10, 20, 4, 71]], band: [[[14, 42], 'm']] });
  // bicho muerto
  var db = { h: [20, 82], n: [31, 82], p: [66, 82], e: [33, 66], m: [34, 50], e2: [37, 66], m2: [40, 50], k: [70, 62], f: [88, 62], k2: [74, 62], f2: [92, 62] };
  F.g_deadbug = svg('Bicho muerto', db, J(db, { e: [22, 68], m: [8, 70], k: [88, 74], f: [108, 78] }), { wk: ['torso'] });
  // leñador en diagonal
  var sl = { h: [60, 24], n: [60, 34], p: [60, 60], k: [72, 74], f: [78, 90], k2: [48, 74], f2: [42, 90] };
  F.g_chop = svg('Leñador en diagonal', J(sl, { e: [72, 28], m: [84, 14], e2: [68, 24], m2: [84, 14] }), J(sl, { h: [56, 28], n: [57, 38], e: [50, 52], m: [36, 68], e2: [46, 48], m2: [36, 68] }),
    { wk: ['torso'], fixed: [[108, 8, 4, 83]], band: [[[108, 12], 'm']] });
  // giro de tronco de rodillas
  var hk = { h: [58, 26], n: [58, 36], p: [58, 62], k: [82, 64], f: [82, 90], k2: [48, 88], f2: [28, 88] };
  F.g_kneelrot = svg('Giro de tronco de rodillas', J(hk, { e: [48, 52], m: [36, 48], e2: [46, 46], m2: [36, 48] }), J(hk, { e: [74, 46], m: [88, 44], e2: [70, 50], m2: [88, 44], h: [62, 26] }),
    { wk: ['torso'], ball: ['m'] });
  // lanzamiento rotacional
  F.g_mbthrow = svg('Lanzamiento rotacional de balón', J(sl, { h: [52, 28], n: [53, 38], p: [56, 62], e: [46, 54], m: [32, 62], e2: [40, 50], m2: [32, 62] }), J(sl, { h: [66, 24], n: [65, 34], p: [64, 58], e: [80, 40], m: [96, 38], e2: [76, 44], m2: [96, 38], k2: [50, 74], f2: [46, 90] }),
    { wk: ['torso', 'thigh', 'thigh2'], ball: ['m'], fixed: [[110, 8, 4, 83]] });
  // 90/90 de cadera
  var nn = { h: [58, 34], n: [59, 44], p: [61, 76], e: [72, 60], m: [78, 78], e2: [48, 60], m2: [42, 78], k: [90, 82], f: [88, 90], k2: [40, 84], f2: [24, 80] };
  F.g_9090 = svg('Giros de cadera 90/90', nn, J(nn, { k: [34, 84], f: [36, 90], k2: [86, 82], f2: [100, 80], e: [72, 60], m: [80, 76] }), { wk: ['thigh', 'thigh2'] });
  // zancada con giro
  var zs = { h: [60, 18], n: [60, 28], p: [60, 54], e: [70, 40], m: [60, 42], e2: [50, 40], m2: [60, 42], k: [66, 72], f: [68, 90], k2: [56, 72], f2: [52, 90] };
  F.g_lungerot = svg('Zancada con giro de tronco', zs, J(zs, { h: [62, 28], n: [60, 38], p: [58, 64], k: [80, 68], f: [80, 90], k2: [48, 84], f2: [28, 88], e: [76, 46], m: [90, 46], e2: [70, 50], m2: [90, 46] }),
    { wk: ['torso', 'thigh'], db: ['m'] });
  // peso muerto a una pierna
  var rd = { h: [60, 18], n: [60, 28], p: [60, 56], e: [62, 42], m: [62, 56], k: [62, 73], f: [62, 90], k2: [56, 72], f2: [54, 88] };
  F.g_sldl = svg('Peso muerto a una pierna', rd, J(rd, { h: [88, 44], n: [78, 47], p: [52, 52], e: [78, 60], m: [78, 74], k: [60, 72], k2: [34, 52], f2: [14, 50] }),
    { wk: ['thigh', 'torso', 'thigh2'], db: ['m'] });
  // pasos laterales con banda
  var mw = { h: [50, 26], n: [50, 36], p: [50, 60], e: [62, 46], m: [56, 56], e2: [38, 46], m2: [44, 56], k: [59, 74], f: [60, 90], k2: [41, 74], f2: [40, 90] };
  F.g_walk = svg('Pasos laterales con banda', mw, J(mw, { h: [58, 26], n: [58, 36], p: [58, 60], e: [70, 46], m: [64, 56], e2: [46, 46], m2: [52, 56], k: [76, 72], f: [84, 90], k2: [46, 74], f2: [40, 90] }),
    { wk: ['thigh', 'thigh2'], band: [['k2', 'k']] });
  // salto de patinador
  var sk = { h: [34, 34], n: [37, 44], p: [42, 62], e: [48, 52], m: [56, 58], e2: [26, 52], m2: [18, 56], k: [44, 76], f: [34, 90], k2: [56, 72], f2: [68, 80] };
  F.g_skater = svg('Salto de patinador', sk, { h: [86, 34], n: [83, 44], p: [78, 62], e: [94, 52], m: [102, 56], e2: [72, 52], m2: [64, 58], k: [64, 72], f: [52, 80], k2: [76, 76], f2: [86, 90] }, { wk: ['thigh', 'thigh2'] });
  // libro abierto (tumbado de lado)
  var ob = { h: [22, 74], n: [33, 76], p: [66, 82], e: [42, 82], m: [54, 86], e2: [40, 84], m2: [54, 87], k: [86, 74], f: [86, 89], k2: [90, 80], f2: [96, 89] };
  F.g_openbook = svg('Libro abierto', ob, J(ob, { h: [21, 72], e: [22, 62], m: [8, 58] }), { wk: ['torso', 'arm'] });
  // rotación externa de hombro
  F.g_er = svg('Rotación externa de hombro', J(st, { e: [72, 48], m: [58, 50], e2: [48, 48], m2: [46, 60] }), J(st, { e: [72, 48], m: [90, 46], e2: [48, 48], m2: [46, 60] }),
    { wk: ['arm', 'fore'], fixed: [[10, 30, 4, 61]], band: [[[14, 50], 'm']] });
  // Y-T-W boca abajo
  var yt = { h: [34, 72], n: [45, 76], p: [76, 80], k: [92, 84], f: [108, 86], e: [34, 84], m: [20, 86], e2: [36, 85], m2: [22, 87] };
  F.g_ytw = svg('Y-T-W boca abajo', yt, J(yt, { h: [34, 66], n: [44, 72], e: [30, 60], m: [16, 54], e2: [34, 62], m2: [22, 56] }), { wk: ['torso', 'arm'] });
  // jalón con brazos estirados
  var pd = { h: [56, 26], n: [58, 36], p: [52, 60], k: [56, 75], f: [58, 90], k2: [48, 75], f2: [46, 90] };
  F.g_pulldown = svg('Jalón con brazos estirados', J(pd, { e: [72, 26], m: [86, 18], e2: [70, 30], m2: [86, 18] }), J(pd, { e: [62, 52], m: [66, 68], e2: [58, 52], m2: [66, 68] }),
    { wk: ['torso', 'arm'], fixed: [[108, 4, 4, 87]], band: [[[108, 8], 'm']] });
  // flexión de muñeca sentado
  var wr = { h: [36, 30], n: [38, 41], p: [40, 68], e: [50, 58], m: [70, 64], k: [66, 68], f: [66, 90] };
  F.g_wrist = svg('Curl de muñeca', J(wr, { m: [70, 68] }), J(wr, { m: [68, 54] }), { wk: ['fore'], db: ['m'], fixed: [[28, 71, 30, 4], [56, 66, 24, 3]] });
  // giro del antebrazo
  F.g_prono = svg('Giro de antebrazo', J(wr, { m: [66, 52] }), J(wr, { m: [72, 70] }), { wk: ['fore'], db: ['m'], fixed: [[28, 71, 30, 4], [56, 66, 24, 3]] });
  // paseo del granjero
  var fw = { h: [52, 18], n: [52, 28], p: [52, 56], e: [60, 42], m: [62, 58], e2: [44, 42], m2: [42, 58], k: [60, 72], f: [66, 90], k2: [46, 72], f2: [40, 90] };
  F.g_farmer = svg('Paseo del granjero', fw, J(fw, { h: [66, 18], n: [66, 28], p: [66, 56], e: [74, 42], m: [76, 58], e2: [58, 42], m2: [56, 58], k: [68, 74], f: [68, 90], k2: [72, 72], f2: [62, 88] }),
    { wk: ['fore', 'fore2', 'torso'], db: ['m', 'm2'] });

  /* =============== ejercicios =============== */
  function X(k, name, sets, reps, o) {
    return { k: k, name: name, sets: sets, reps: reps, uni: o.uni || null, hold: o.hold || null, note: o.note || null, kg: !!o.kg, cue: o.cue, gym: o.gym || null, alt: null, secs: sets * ((o.hold || 40) + 55) * (o.uni ? 1.3 : 1) };
  }
  function G(k, name, cue) { return { k: k, name: name, cue: cue || null }; }

  var E = {
    trot: X('g_trot', 'Rotación torácica en cuadrupedia', 2, '8', { uni: 'por lado', note: 'Para el golf: más giro de hombros sin forzar la zona lumbar.', cue: ['A cuatro patas, una mano detrás de la nuca.', 'Lleva el codo hacia la otra muñeca y ábrelo hacia el techo, siguiéndolo con la mirada.', 'La cadera no se mueve: solo gira el pecho.'] }),
    pallof: X('g_pallof', 'Press Pallof con banda (antirrotación)', 3, '10', { uni: 'por lado', note: 'Para el golf: estabilidad para que el tronco no se «escape» en el impacto.', cue: ['De lado a la banda (atada a una puerta a la altura del pecho), pies algo más abiertos que la cadera, manos juntas en el pecho.', 'Estira los brazos al frente, aguanta 2 segundos y vuelve al pecho.', 'No dejes que la banda te gire: aprieta glúteos y abdomen.'], gym: G('g_pallof', 'Press Pallof en polea') }),
    deadbug: X('g_deadbug', 'Bicho muerto', 3, '8', { uni: 'por lado', cue: ['Tumbado boca arriba, brazos al techo y rodillas a 90°.', 'Estira a la vez un brazo atrás y la pierna contraria, soltando el aire, y vuelve.', 'La zona lumbar no se despega del suelo.'] }),
    chop: X('g_chop', 'Leñador en diagonal con banda', 3, '10', { uni: 'por lado', kg: true, note: 'Para el golf: la misma diagonal que la bajada del swing.', cue: ['De pie, banda o mancuerna agarrada con las dos manos por encima de un hombro.', 'Lleva las manos en diagonal hasta la cadera contraria girando tronco y pie de atrás.', 'El giro sale de la cadera, los brazos solo acompañan.'], gym: G('g_chop', 'Leñador en polea alta') }),
    kneelrot: X('g_kneelrot', 'Giro de tronco de rodillas con peso', 3, '10', { uni: 'por lado', kg: true, cue: ['Una rodilla en el suelo y el otro pie delante, peso agarrado al pecho con los brazos semiestirados.', 'Gira el tronco hacia la pierna adelantada y vuelve controlando.', 'Cadera quieta y espalda larga.'] }),
    mbthrow: X('g_mbthrow', 'Lanzamiento rotacional de balón medicinal', 4, '6', { uni: 'por lado', kg: true, note: 'Potencia: rápido y explosivo, es velocidad de palo.', cue: ['De lado a una pared resistente, a un par de pasos, balón a la altura de la cadera de atrás.', 'Carga la pierna de atrás y lanza contra la pared girando primero la cadera.', 'Para si la pared o el balón no son seguros: hazlo sin soltarlo.'] }),
    splank: X('sideplank', 'Plancha lateral', 3, '30 s', { uni: 'por lado', hold: 30, cue: ['De lado, apoyado en el antebrazo y el pie.', 'Sube la cadera hasta quedar recto y aguanta.', 'El codo justo debajo del hombro.'] }),
    n9090: X('g_9090', 'Giros de cadera 90/90', 2, '8', { uni: 'por lado', note: 'Para el golf: rotación de cadera para girar sin balancearte.', cue: ['Sentado, una pierna doblada delante y otra al lado, las dos a 90°. Manos detrás si hace falta.', 'Gira las rodillas al otro lado sin levantar los talones.', 'Despacio y sin dolor en la rodilla.'] }),
    bridge: X('bridge1', 'Puente de glúteo a una pierna', 3, '12', { uni: 'por pierna', kg: true, note: 'Para el golf: el glúteo frena el balanceo y da potencia.', cue: ['Boca arriba, un pie apoyado y la otra pierna estirada.', 'Sube la cadera apretando el glúteo y baja despacio.', 'La cadera no se inclina hacia un lado.'], gym: G('hipthrust', 'Hip thrust en máquina') }),
    lungerot: X('g_lungerot', 'Zancada atrás con giro de tronco', 3, '10', { uni: 'por pierna', kg: true, cue: ['De pie, peso al pecho.', 'Da una zancada atrás y, abajo, gira el tronco hacia la pierna de delante. Vuelve al centro y sube.', 'La rodilla de delante sigue apuntando al frente.'] }),
    sldl: X('g_sldl', 'Peso muerto a una pierna', 3, '10', { uni: 'por pierna', kg: true, note: 'Equilibrio y cadena posterior: te mantiene en tu postura de golpeo.', cue: ['De pie sobre una pierna, rodilla suelta, peso en la mano contraria.', 'Inclina el tronco llevando la otra pierna atrás hasta notar el isquio, y vuelve.', 'Espalda recta y caderas niveladas. Apóyate en la pared si pierdes el equilibrio.'] }),
    walk: X('g_walk', 'Pasos laterales con banda', 3, '12', { uni: 'por lado', note: 'Glúteo medio: cadera firme al cargar y al pegar.', cue: ['Banda por encima de las rodillas, medio agachado.', 'Camina de lado con pasos cortos, sin juntar del todo los pies.', 'Las rodillas no se meten hacia dentro.'] }),
    goblet: X('goblet', 'Sentadilla goblet', 3, '10', { kg: true, cue: ['De pie, peso pegado al pecho.', 'Baja como si te sentaras y sube empujando el suelo.', 'Rodillas siguiendo la punta de los pies.'], gym: G('legpress', 'Prensa de piernas') }),
    jump: X('squatjump', 'Sentadilla con salto', 4, '6', { note: 'Potencia contra el suelo: más distancia.', cue: ['Pies al ancho de la cadera.', 'Baja un poco y salta; aterriza suave con las rodillas flexionadas.', 'Calidad antes que cantidad. Sin salto si te duelen las rodillas.'] }),
    skater: X('g_skater', 'Saltos de patinador', 3, '8', { uni: 'por lado', note: 'Potencia lateral para pasar el peso al pie delantero.', cue: ['Sobre una pierna, rodilla flexionada.', 'Salta de lado a la otra pierna y frena el aterrizaje 1 segundo.', 'La rodilla no se va hacia dentro al caer.'] }),
    openbook: X('g_openbook', 'Libro abierto', 2, '8', { uni: 'por lado', cue: ['Tumbado de lado, rodillas dobladas y brazos estirados al frente, manos juntas.', 'Abre el brazo de arriba hasta el otro lado siguiéndolo con la mirada.', 'Las rodillas siguen juntas y apoyadas.'] }),
    row: X('row1', 'Remo con mancuerna a una mano', 3, '12', { uni: 'por lado', kg: true, note: 'Dorsal: sujeta el brazo adelantado en la bajada.', cue: ['Mano y rodilla en un banco, espalda recta.', 'Tira del peso hacia la cadera.', 'No gires el tronco para subirlo.'], gym: G('rowmachine', 'Remo en máquina') }),
    er: X('g_er', 'Rotación externa de hombro con banda', 3, '12', { uni: 'por lado', note: 'Manguito rotador: protege el hombro.', cue: ['De pie, codo pegado al costado a 90°, toalla entre codo y cuerpo, banda en la mano.', 'Abre el antebrazo hacia fuera y vuelve despacio.', 'Muy ligero: el codo no se separa.'], gym: G('g_er', 'Rotación externa en polea') }),
    ytw: X('g_ytw', 'Y-T-W boca abajo', 2, '8', { cue: ['Boca abajo (suelo o banco inclinado), frente apoyada.', 'Sube los brazos formando una Y, luego una T y luego una W, apretando entre las escápulas.', 'Sin peso o muy ligero; no subas los hombros a las orejas.'] }),
    pulldown: X('g_pulldown', 'Jalón con brazos estirados', 3, '12', { kg: true, cue: ['De pie, banda atada arriba, brazos estirados al frente.', 'Lleva las manos hasta los muslos sin doblar los codos.', 'Costillas abajo, no arquees la espalda.'], gym: G('g_pulldown', 'Jalón en polea con barra') }),
    wrist: X('g_wrist', 'Curl de muñeca (palma arriba y palma abajo)', 3, '15', { kg: true, note: 'Antebrazos: controlan la cara del palo y cuidan el codo.', cue: ['Sentado, antebrazo apoyado en el muslo o la mesa, muñeca fuera.', 'Sube y baja solo la muñeca. Una serie con la palma arriba y otra con la palma abajo.', 'Peso ligero y sin tirones.'] }),
    prono: X('g_prono', 'Giro de antebrazo con peso', 2, '12', { uni: 'por lado', kg: true, cue: ['Antebrazo apoyado, coge la mancuerna por un extremo como si fuera un martillo.', 'Gira la mano palma arriba y palma abajo despacio.', 'Acorta el agarre si pesa demasiado.'] }),
    farmer: X('g_farmer', 'Paseo del granjero', 3, '40 s', { hold: 40, kg: true, note: 'Agarre y tronco firme los 18 hoyos.', cue: ['Una mancuerna pesada en cada mano (o bolsas cargadas).', 'Camina erguido con pasos cortos mientras corre el tiempo.', 'Hombros abajo y atrás.'] })
  };

  var BASE = [
    { title: 'Core y rotación', sub: 'Oblicuos y tronco', ex: ['trot', 'pallof', 'deadbug', 'chop', 'kneelrot', 'splank'] },
    { title: 'Cadera y piernas', sub: 'Glúteo y equilibrio', ex: ['n9090', 'bridge', 'goblet', 'lungerot', 'sldl', 'walk'] },
    { title: 'Espalda y brazos', sub: 'Hombro, dorsal y muñeca', ex: ['openbook', 'row', 'er', 'ytw', 'pulldown', 'wrist', 'prono', 'farmer'] }
  ];
  var POWER = [
    { title: 'Potencia rotacional', sub: 'Velocidad de palo', ex: ['trot', 'mbthrow', 'chop', 'pallof', 'deadbug', 'splank'] },
    { title: 'Potencia de piernas', sub: 'Empujar el suelo', ex: ['n9090', 'jump', 'skater', 'bridge', 'sldl', 'walk'] },
    { title: 'Espalda y brazos', sub: 'Hombro, dorsal y muñeca', ex: ['openbook', 'row', 'er', 'ytw', 'pulldown', 'wrist', 'prono', 'farmer'] }
  ];
  var NAMES = ['Base', 'Base', 'Más carga', 'Más carga', 'Potencia', 'Potencia', 'Potencia', 'Descarga'];
  window.GOLF_PLAN = NAMES.map(function (name, i) {
    var w = i + 1;
    return { n: w, name: name, days: (w >= 5 && w <= 7 ? POWER : BASE).map(function (d, j) {
      return { n: j + 1, title: d.title, sub: d.sub, ex: d.ex.map(function (id) {
        var x = J(E[id], {});
        if ((w === 3 || w === 4) && x.kg) x.sets = x.sets + 1;   // semanas 3-4: una serie más con peso
        if (w === 8) x.sets = Math.max(2, x.sets - 1);           // semana 8: descarga
        x.secs = Math.round(x.secs * x.sets / E[id].sets);
        return x;
      }) };
    }) };
  });
})();
