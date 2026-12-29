# Aprendizajes de diseño

| Patrón | Para qué sirve | Cómo se calcula | Coste | Qué falló |
|---|---|---|---|---|
| Vista aérea (golf, `entreno/golf.css`) | Apps con distancias o posiciones: ver huecos de un vistazo | Altura = distancia; lado = hacia dónde se desvía; separación en `golf-mapa.js` (función pura) | Medio | Con distancias parecidas las etiquetas se pisaban: hay que repartirlas. El lado es orientativo y hay que decirlo en pantalla |
| Elegir propuesta en una sola pantalla | Comparar maquetas en el móvil | Tres botones A/B/C sobre la misma pestaña | Bajo | Tres tableros anchos en un lienzo se veían diminutos y no se exploraban bien |
| Marcador (entreno, `entreno/marcador.css`) | Uso entre series: se lee desde el suelo | Un color por día en `--day`; el descanso tapa la figura y el relleno azul baja con `scaleY` | Medio | Una regla `>*{position:relative}` anulaba el relleno; una palabra larga del cartel se partía (ajustar tamaño a la palabra más larga) |
| Mapa muscular (`entreno/progreso.html`) | Ver qué se trabaja y qué falta | Tabla ejercicio → músculos (`musculos.js`); hechas frente a previstas por semana del plan | Medio | Las series marcadas no tienen fecha: la «semana» es la del plan, no la del calendario |
| Fichero (biblioteca, `biblioteca/`) | Listas personales que se releen | Fichas de cartulina con sello y fecha; guardado en un repo privado (`nube.js`) con mezcla por ficha y hora (`estado.js`) | Medio | La API de GitHub deja cachear 60 s: hay que pedir `no-store`. El cuadro de texto fijo cortaba las opiniones largas |
