"""Genera la migración V9 con los favoritos de Dropi (favoritos_dropi.xlsx, exportado del panel el 24 nov 2026).

Uso:  python tools/dropi/generar_v9.py <ruta a favoritos_dropi.xlsx>
Escribe backend/src/main/resources/db/migration/V9__catalogo_dropi.sql. Precio = precio sugerido de Dropi,
costo = precio de proveedor. Las imágenes llegan con la sincronización (DropiSync) cuando hay DROPI_TOKEN.
"""
import os
import re
import sys

import openpyxl

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SALIDA = os.path.join(RAIZ, 'backend', 'src', 'main', 'resources', 'db', 'migration', 'V9__catalogo_dropi.sql')

VEHICULOS = 'carro,moto,camion,carga,flotas'
ESPACIOS = 'casa,apartamento,negocio'


def clasificar(cat: str, nombre: str) -> tuple[str, str, str]:
    """(categoría de la tienda, activos donde aplica, requiere)."""
    n = nombre.lower()
    if cat == 'GPS MASCOTA':
        return 'GPS', ('mascotas,' + VEHICULOS) if ('carro' in n or 'auto' in n) else 'mascotas', ''
    if cat == 'GPS PERSONA/OBJETO':
        return 'GPS', 'personas,mascotas', ''
    if cat == 'GPS VEHICULO/CARGA':
        return 'GPS', VEHICULOS, ''
    if cat == 'GPS GENERAL':
        if 'taladro' in n:
            return 'MAS', '', ''
        return 'GPS', VEHICULOS + ',personas,mascotas', ''
    if cat == 'CAMARA':
        if any(k in n for k in ('carro', 'auto', 'retrovisor', 'reversa', 'dvr')):
            return 'CAMARA', 'carro,camion,flotas', ''
        return 'CAMARA', ESPACIOS + ',finca', 'strt205'
    if cat == 'CAMARA SEGURIDAD':
        if 'timbre' in n:
            return 'TELEPORTERO', ESPACIOS, ''
        if 'nvr' in n:
            return 'CAMARA', 'negocio,casa,finca', ''
        return 'CAMARA', ESPACIOS, 'strt205'
    if cat == 'CANDADOS / ALARMAS':
        if 'inflador' in n:
            return 'ACCESORIO', 'carro,camion,flotas', ''
        if 'moto' in n or 'disco' in n:
            return 'ALARMA', 'moto', ''
        if 'carro' in n or 'coche' in n:
            return 'ALARMA', 'carro', ''
        if 'cerradura' in n or 'biometrico' in n:
            return 'CERRADURA', ESPACIOS, ''
        if 'kit alarma' in n or 'sensor' in n:
            return 'ALARMA', ESPACIOS + ',finca', ''
        return 'CERRADURA', ESPACIOS + ',finca', ''  # candados de huella
    if cat == 'LAMPARA':
        return 'SENSOR', 'casa,finca,negocio', ''
    if cat == 'HOGAR INTELIGENTE / SENSORES':
        if 'timbre' in n:
            return 'TELEPORTERO', ESPACIOS, ''
        if 'enchufe' in n:
            return 'IA', 'casa,apartamento,negocio', ''
        return 'SENSOR', 'casa,apartamento,finca,negocio', ''
    if cat == 'ALEXA / IA':
        return 'IA', 'casa,apartamento,negocio', ''
    if cat == 'ACCESORIOS VEHICULO / OTROS':
        if 'cortador de pelo' in n:
            return 'MAS', '', ''
        return 'ACCESORIO', 'carro,camion,flotas', ''
    return 'MAS', '', ''  # cubos, rompecabezas, ajedrez


DESCRIPCION = {
    'GPS': 'Ubícalo desde tu celular en tiempo real.',
    'CAMARA': 'Mira en vivo y graba lo que pasa, desde tu celular.',
    'TELEPORTERO': 'Ve y habla con quien llega a tu puerta.',
    'CERRADURA': 'Abre sin llaves y controla quién entra.',
    'ALARMA': 'Suena y te avisa cuando alguien intenta llevárselo.',
    'SENSOR': 'Se enciende o te avisa cuando detecta movimiento.',
    'IA': 'Controla tu casa con la voz o desde el celular.',
    'ACCESORIO': 'Accesorio práctico para tu vehículo.',
    'MAS': 'Producto seleccionado de nuestro catálogo.',
}


def titulo(nombre: str) -> str:
    t = re.sub(r'\s+', ' ', nombre.strip())
    if t.isupper() or t.islower():
        t = t.title()
    for sigla in ('Gps', 'Hd', 'Ip', 'Led', 'Dvr', 'Nvr', 'Sim', 'Gsm', 'Wifi', 'Ia', 'Mt'):
        t = re.sub(rf'\b{sigla}\b', sigla.upper() if sigla != 'Wifi' else 'WiFi', t)
    return t


def sql(s) -> str:
    return "'" + str(s).replace("'", "''") + "'"


def main(ruta: str) -> None:
    ws = openpyxl.load_workbook(ruta, read_only=True)['Favoritos']
    filas = list(ws.iter_rows(min_row=2, values_only=True))
    valores, vistos = [], set()
    for f in filas:
        dropi_id, _nuevo, cat, nombre, proveedor, _pid, ciudad, _bod, stock, dispon, *_ = f
        if not dropi_id or dropi_id in vistos:
            continue
        vistos.add(dropi_id)
        costo, precio = f[18], f[19]
        categoria, activos, requiere = clasificar(str(cat), str(nombre))
        specs = ','.join(x for x in (f'Despacho desde {str(ciudad).title()}' if ciudad else '', f'Stock {int(stock or 0)}') if x)
        publicado = 'TRUE' if int(stock or 0) > 0 else 'FALSE'
        valores.append(
            f"({sql('d' + str(dropi_id))}, {sql(titulo(str(nombre)))}, {sql(DESCRIPCION[categoria])}, {sql(categoria)}, "
            f"{sql(activos)}, {int(precio)}, {int(costo)}, {sql(specs)}, {sql(dropi_id)}, {sql(requiere)}, 'dropi', {publicado})"
        )
    cuerpo = ',\n'.join(valores)
    with open(SALIDA, 'w', encoding='utf-8', newline='\n') as out:
        out.write(
            '-- Catálogo real: favoritos de Dropi del 24 nov 2026 (generado por tools/dropi/generar_v9.py; no editar a mano).\n'
            '-- precio = precio sugerido de Dropi, costo = precio de proveedor. Sin stock → sin publicar.\n'
            '-- Las imágenes, el stock y los precios se actualizan con DropiSync (cada hora, si hay DROPI_TOKEN).\n'
            '-- Los mock de V8 que ahora tienen equivalente real dejan de publicarse.\n'
            "UPDATE producto SET publicado = FALSE WHERE slug IN ('strt200', 'strt203', 'strt204');\n\n"
            'INSERT INTO producto (slug, nombre, descripcion, categoria, activos, precio, costo, specs, dropi_id, requiere, origen, publicado) VALUES\n'
            + cuerpo + ';\n'
        )
    print(len(valores), 'productos ->', SALIDA)


if __name__ == '__main__':
    main(sys.argv[1])
