# Aprendizajes de diseño

| Patrón | Para qué sirve | Cómo se calcula | Coste | Qué falló |
|---|---|---|---|---|
| Vista aérea (golf, `entreno/golf.css`) | Apps con distancias o posiciones: ver huecos de un vistazo | Altura = distancia; lado = hacia dónde se desvía; separación en `golf-mapa.js` (función pura) | Medio | Con distancias parecidas las etiquetas se pisaban: hay que repartirlas. El lado es orientativo y hay que decirlo en pantalla |
| Elegir propuesta en una sola pantalla | Comparar maquetas en el móvil | Tres botones A/B/C sobre la misma pestaña | Bajo | Tres tableros anchos en un lienzo se veían diminutos y no se exploraban bien |
