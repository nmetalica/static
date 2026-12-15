#!/usr/bin/env python3
"""Crea un proyecto nuevo y lo añade al menú.

Uso:
  python3 nuevo.py mi-proyecto "Título" "Descripción corta" --cat dia --icono book --color "#2f6b57"
  python3 nuevo.py mi-proyecto "Título" "Descripción" --html /ruta/a/pagina.html   # copia tu HTML como index.html
  python3 nuevo.py --iconos      # lista los iconos disponibles
"""
import argparse, json, re, shutil, sys
from pathlib import Path

R = Path(__file__).parent
SCRIPT = '<script src="../assets/volver.js" defer></script>'

ap = argparse.ArgumentParser()
ap.add_argument("carpeta", nargs="?")
ap.add_argument("titulo", nargs="?")
ap.add_argument("descripcion", nargs="?", default="")
ap.add_argument("--cat", default="dia")
ap.add_argument("--icono", default="doc")
ap.add_argument("--color", default="#555555")
ap.add_argument("--html")
ap.add_argument("--iconos", action="store_true")
a = ap.parse_args()

iconos = json.loads((R / "assets/iconos.json").read_text(encoding="utf-8"))
if a.iconos:
    print(", ".join(iconos)); sys.exit()
if not a.carpeta or not a.titulo:
    ap.error("faltan carpeta y título")
if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", a.carpeta):
    sys.exit("La carpeta solo puede llevar minúsculas, números y guiones.")
if a.icono not in iconos:
    sys.exit("Icono desconocido. Usa --iconos para ver la lista.")

pj = R / "proyectos.json"
d = json.loads(pj.read_text(encoding="utf-8"))
if a.cat not in {c["id"] for c in d["categorias"]}:
    sys.exit("Categoría desconocida. Disponibles: " + ", ".join(c["id"] for c in d["categorias"])
             + " (o añade una en proyectos.json)")
if any(p["id"] == a.carpeta for p in d["proyectos"]):
    sys.exit("Ya existe un proyecto con esa carpeta.")

dest = R / a.carpeta
dest.mkdir(exist_ok=True)
idx = dest / "index.html"
if a.html:
    shutil.copy(a.html, idx)
    txt = idx.read_text(encoding="utf-8", errors="replace")
    if "volver.js" not in txt:
        txt = txt.replace("</body>", SCRIPT + "\n</body>", 1) if "</body>" in txt else txt + "\n" + SCRIPT
        idx.write_text(txt, encoding="utf-8")
elif not idx.exists():
    idx.write_text(f'<!doctype html>\n<html lang="es"><head><meta charset="utf-8">'
                   f'<meta name="viewport" content="width=device-width,initial-scale=1">'
                   f'<title>{a.titulo}</title></head>\n<body>\n<h1>{a.titulo}</h1>\n{SCRIPT}\n</body></html>\n',
                   encoding="utf-8")

d["proyectos"].append({"id": a.carpeta, "titulo": a.titulo, "descripcion": a.descripcion,
                       "ruta": a.carpeta + "/", "icono": a.icono, "color": a.color, "categoria": a.cat})
pj.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Listo: {a.carpeta}/index.html y entrada en proyectos.json. Haz commit y push.")
