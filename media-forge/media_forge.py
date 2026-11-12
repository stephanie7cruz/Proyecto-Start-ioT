"""media-forge: foto de producto → mapa de profundidad (capa A) y modelo 3D (capa B) → registro PENDIENTE en /admin/medios.

Uso:
  FAL_KEY=... API_URL=https://api-staging.startiot.co ADMIN_EMAIL=... ADMIN_PASSWORD=... \
  MEDIA_BUCKET=startiot-media python media_forge.py depth            # profundidad para todo el catálogo
  python media_forge.py glb --slugs strt3,strt6                       # 3D solo para los elegidos (top ventas)
  python media_forge.py depth --dry-run                               # muestra qué haría, sin gastar

Modelos (fal.ai, configurables porque los catálogos cambian):
  FAL_DEPTH_MODEL = fal-ai/image-preprocessors/depth-anything/v2   (cambiar a Depth Anything 3 cuando fal lo publique)
  FAL_3D_MODEL    = fal-ai/sam-3/3d-objects
Con MEDIA_BUCKET el archivo se copia al bucket propio (gcloud storage cp) y se registra esa URL; sin él, la URL de fal.
Nada se publica solo: cada medio queda PENDIENTE hasta que alguien lo aprueba en /admin/medios (derechos y fidelidad).
Solo librería estándar + gcloud CLI. ponytail: secuencial; paralelizar si el catálogo pasa de unos cientos.
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import urllib.request

API = os.environ.get("API_URL", "http://localhost:8080").rstrip("/")
MODELOS = {
    "depth": (os.environ.get("FAL_DEPTH_MODEL", "fal-ai/image-preprocessors/depth-anything/v2"), (".png", ".jpg", ".jpeg", ".webp")),
    "glb": (os.environ.get("FAL_3D_MODEL", "fal-ai/sam-3/3d-objects"), (".glb",)),
}


def http(method, url, body=None, headers=None, timeout=600):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"Content-Type": "application/json", **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode() or "null")


def primera_url(obj, extensiones):
    """Primera URL dentro de la respuesta del modelo cuya ruta termine en alguna extensión (la forma varía por modelo)."""
    texto = json.dumps(obj)
    for url in re.findall(r'https://[^"\s]+', texto):
        if url.split("?")[0].lower().endswith(extensiones):
            return url
    return None


def subir(url, destino):
    bucket = os.environ.get("MEDIA_BUCKET")
    if not bucket:
        return url, None
    with tempfile.TemporaryDirectory() as tmp:
        local = pathlib.Path(tmp) / pathlib.Path(destino).name
        urllib.request.urlretrieve(url, local)
        subprocess.run(["gcloud", "storage", "cp", str(local), f"gs://{bucket}/{destino}"], check=True)
        return f"https://storage.googleapis.com/{bucket}/{destino}", local.stat().st_size


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("tipo", choices=MODELOS)
    ap.add_argument("--slugs", help="lista separada por comas; por defecto todo el catálogo")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args(argv)
    modelo, ext = MODELOS[a.tipo]

    productos = http("GET", f"{API}/api/tienda/productos")
    if a.slugs:
        quiero = {s.strip().lower() for s in a.slugs.split(",")}
        productos = [p for p in productos if p["slug"] in quiero]
    print(f"{len(productos)} producto(s) · {a.tipo} · {modelo}")
    if a.dry_run:
        for p in productos:
            print(" ", p["slug"], p["imagen"])
        return 0

    key = os.environ["FAL_KEY"]
    token = http("POST", f"{API}/usuarios/login",
                 {"correo": os.environ["ADMIN_EMAIL"], "contrasena": os.environ["ADMIN_PASSWORD"]})["token"]
    fallos = 0
    for p in productos:
        try:
            res = http("POST", f"https://fal.run/{modelo}", {"image_url": p["imagen"]}, {"Authorization": f"Key {key}"})
            url = primera_url(res, ext)
            if not url:
                raise RuntimeError(f"sin archivo {ext} en la respuesta: {json.dumps(res)[:200]}")
            final, bytes_ = subir(url, f"{a.tipo}/{p['slug']}{pathlib.Path(url.split('?')[0]).suffix}")
            http("POST", f"{API}/api/admin/medios",
                 {"productoId": p["id"], "tipo": a.tipo, "url": final, "bytes": bytes_, "origen": modelo.split("/")[-1][:40],
                  "licencia": "propia" if os.environ.get("MEDIA_BUCKET") else "fal"},
                 {"Authorization": f"Bearer {token}"})
            print("ok", p["slug"], final)
        except Exception as e:  # un producto que falla no detiene el lote
            fallos += 1
            print("ERROR", p["slug"], e, file=sys.stderr)
    return 1 if fallos else 0


if __name__ == "__main__":
    if os.environ.get("SELF_CHECK"):
        assert primera_url({"image": {"url": "https://x/a.png"}}, (".png",)) == "https://x/a.png"
        assert primera_url({"individual_glbs": [{"url": "https://x/m.glb?t=1"}], "p": "https://x/p.png"}, (".glb",)) == "https://x/m.glb?t=1"
        assert primera_url({"u": "https://x/a.ply"}, (".glb",)) is None
        print("self-check ok")
        sys.exit(0)
    sys.exit(main())
