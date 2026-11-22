"""
Descarga los modelos realistas de Sketchfab que usa «Crea tu escudo» (lista en modelos.json).

Sketchfab solo entrega descargas a usuarios con cuenta: el token es tuyo y no se guarda en ningún archivo.
  1. Entra a https://sketchfab.com/settings/password y copia tu «API token».
  2. En una terminal, desde la raíz del repo:
       PowerShell:  $env:SKETCHFAB_TOKEN = "tu-token"; python tools/modelos3d/descargar.py
       Git Bash:    SKETCHFAB_TOKEN=tu-token python tools/modelos3d/descargar.py
Resultado: tools/modelos3d/fuentes/<nombre>/ (glTF con texturas) y fuentes/creditos.json (autor y licencia, que
el visor muestra porque la licencia CC BY lo exige). La carpeta fuentes/ no va a git.
"""
import io
import json
import os
import sys
import urllib.request
import zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
FUENTES = os.path.join(AQUI, 'fuentes')
API = 'https://api.sketchfab.com/v3/models/'


def pedir(url, token=None):
    h = {'User-Agent': 'StartIoT-modelos/1.0'}
    if token:
        h['Authorization'] = 'Token ' + token
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120)


def main():
    token = os.environ.get('SKETCHFAB_TOKEN', '').strip()
    if not token:
        sys.exit('Falta SKETCHFAB_TOKEN (ver las instrucciones al inicio de este archivo).')
    modelos = json.load(open(os.path.join(AQUI, 'modelos.json'), encoding='utf-8'))
    os.makedirs(FUENTES, exist_ok=True)
    creditos = {}
    for nombre, m in modelos.items():
        if nombre.startswith('_') or 'uid' not in m:
            continue
        for clave, uid in (('', m['uid']), ('_remolque', m.get('remolque'))):
            if not uid:
                continue
            destino = os.path.join(FUENTES, nombre + clave)
            info = json.load(pedir(API + uid))
            creditos[nombre + clave] = {
                'nombre': info['name'], 'autor': info['user']['displayName'],
                'licencia': (info.get('license') or {}).get('label', ''), 'url': info['viewerUrl'],
            }
            if os.path.exists(os.path.join(destino, 'scene.gltf')):
                print('ya está', nombre + clave)
                continue
            print('descargando', nombre + clave, '—', info['name'])
            enlace = json.load(pedir(API + uid + '/download', token))['gltf']['url']
            zipfile.ZipFile(io.BytesIO(pedir(enlace).read())).extractall(destino)
    json.dump(creditos, open(os.path.join(FUENTES, 'creditos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Listo:', len(creditos), 'modelos en', FUENTES)


if __name__ == '__main__':
    main()
