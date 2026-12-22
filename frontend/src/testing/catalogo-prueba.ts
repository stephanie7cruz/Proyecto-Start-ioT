/**
 * SOLO PARA PRUEBAS. Copia del catálogo de las migraciones V2, V3 y V8 para las pruebas unitarias del configurador.
 * La app nunca importa este archivo: en ejecución los productos vienen del feed del CRM (`?action=productos`).
 */
import { ActivoId, Equipo } from '../app/features/personaliza/configurador.data';
import { Producto } from '../app/core/services/tienda.service';

export interface Dispositivo {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: 'GPS' | 'ACCESORIO';
  activos: ActivoId[];
  precio: number;
  imagen: string;
  specs: string[];
  /** Ids con los que funciona (unión de los dos sentidos del campo "Compatible" del legacy). */
  compatibles: string[];
}

/** El legacy escribió miles con punto ("627.200" → 627,2). Se corrige aquí. */
export function normalizarPrecio(valor: number): number {
  return Math.round(valor < 1000 ? valor * 1000 : valor);
}

interface LegacyItem {
  id: string;
  name: string;
  description: string;
  categoria: string;
  activo: string;
  precio: number;
  img: string;
  especificaciones: string;
  Compatible: string;
}

const LEGACY: LegacyItem[] = [
  { id: 'STRT1', name: 'MEITRACK P88L', description: 'Mini rastreador personal.', categoria: 'GPS', activo: 'Personas', precio: 721067.01, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307015/STRT1.IMAGEN.061611_xekhkg.png`, especificaciones: '0 A 30 V, IP68, Compacto, Ligero, Resistente', Compatible: 'No compatible' },
  { id: 'STRT2', name: 'PIONNER X101', description: 'Alertas de encendido, apagado y desconexión.', categoria: 'GPS', activo: 'Camion', precio: 332800.4, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267693/5_rdykay.png`, especificaciones: 'Alertas, Compacto, GPS, Desconexión, Fácil', Compatible: '' },
  { id: 'STRT3', name: 'GPS VT08F', description: 'Rastreador GSM y GPS para motos, carros y camiones.', categoria: 'GPS', activo: 'Carro, Moto, Camion', precio: 153051.14, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307011/STRT3.IMAGEN.055928_aprt3t.png`, especificaciones: 'GSM, GPS, Motocicletas, Compacto, Rastreo', Compatible: 'STRT9, STRT10' },
  { id: 'STRT4', name: 'VT03EF', description: 'Rastreador GPS compacto para la carga.', categoria: 'GPS', activo: 'Carga, Carro', precio: 262400.14, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267696/15_x3hyfa.png`, especificaciones: 'GPS, Compacto, Carga, Resistente', Compatible: '' },
  { id: 'STRT5', name: 'VT03SF', description: 'Rastreador GPS compacto para la carga.', categoria: 'GPS', activo: 'Carga', precio: 318932.82, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307203/STRT5.IMAGEN.060659_t7jl18.png`, especificaciones: 'GPS, Compacto, Carga, Resistente', Compatible: 'STRT9, STRT10' },
  { id: 'STRT6', name: 'OBD 6F PROTRACK', description: 'Se conecta al puerto OBD. Funciona en vehículos eléctricos.', categoria: 'GPS', activo: 'Carro, Moto', precio: 217599.78, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307205/STRT6.IMAGEN.060120_stsw7m.png`, especificaciones: '9-90 V, Eléctricos, OBD, Compacto, Fácil', Compatible: 'STRT9, STRT10' },
  { id: 'STRT7', name: 'GPS CIGARRETE', description: 'Rastreador plug and play: va en el encendedor.', categoria: 'GPS', activo: 'Carro', precio: 224000.27, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307204/STRT7.IMAGEN.055902_pkmcle.png`, especificaciones: '9-90 V, Plug and play, Fácil, Compacto, GPS', Compatible: '' },
  { id: 'STRT9', name: 'MIC SENSIBILIDAD', description: 'Micrófono de alta sensibilidad para escuchar la cabina.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas', precio: 15359.95, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307205/STRT9.IMAGEN.192908_aoeqak.png`, especificaciones: 'Alta sensibilidad, Audio, Grabación, Compacto', Compatible: 'STRT2, STRT3, STRT18, STRT19, STRT20, STRT21, STRT22, STRT24' },
  { id: 'STRT10', name: 'RAMAL CONEXIÓN', description: 'Arnés para conectar el rastreador a la energía del vehículo.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas, Moto, Carga', precio: 19199.94, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307253/STRT10.IMAGEN.151952_gm7jle.png`, especificaciones: 'Conexión, Compacto, Flexible, Fácil', Compatible: 'STRT2, STRT3, STRT18, STRT19, STRT20, STRT21' },
  { id: 'STRT17', name: 'KNIGHT X 100', description: 'Rastreador avanzado con GNSS, LTE, WiFi y BLE.', categoria: 'GPS', activo: 'Carga', precio: 544000, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307210/STRT17.IMAGEN.061142_jsxcr4.png`, especificaciones: 'GNSS, LTE, WiFi, BLE, Avanzado', Compatible: 'STRT9, STRT10' },
  { id: 'STRT18', name: 'SOLARGUARD X200', description: 'Candado electrónico con GPS y energía solar.', categoria: 'GPS', activo: 'Flotas', precio: 1919999, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307540/STRT18.IMAGEN.060901_xqvi8g.png`, especificaciones: 'GPS, Solar, Electrónico, Candado', Compatible: 'STRT9, STRT10' },
  { id: 'STRT19', name: 'SOLAR X 120', description: 'Cerradura electrónica con GPS y energía solar.', categoria: 'GPS', activo: 'Flotas', precio: 959999, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307518/STRT19.IMAGEN.060919_xr3ixd.png`, especificaciones: 'GPS, Solar, Electrónica, Cerradura', Compatible: 'STRT9, STRT10' },
  { id: 'STRT20', name: 'SOLAR X 110', description: 'Rastreador GNSS y LTE para flotas.', categoria: 'GPS', activo: 'Flotas', precio: 831.999, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267696/17_k4hbhs.png`, especificaciones: 'GNSS, LTE, Rastreador, Gestión', Compatible: 'STRT9, STRT10' },
  { id: 'STRT21', name: 'HEROX 100', description: 'Rastreador GPS con BLE y alertas precisas.', categoria: 'GPS', activo: 'Carga, Camion, Flotas', precio: 627.2, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307570/STRT21.IMAGEN.055533_bpuihm.png`, especificaciones: 'GPS, BLE, Alertas, Preciso', Compatible: 'STRT9, STRT10' },
  { id: 'STRT22', name: 'TORCHX 110', description: 'Rastreador 4G con interfaz OBDII avanzada.', categoria: 'GPS', activo: 'Flotas', precio: 627.2, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739266187/4_gaaamc.png`, especificaciones: '4G, OBDII, Interfaz, Avanzado', Compatible: '' },
  { id: 'STRT24', name: 'WARRIORX 100', description: 'Rastreador robusto con conectividad 4G LTE.', categoria: 'GPS', activo: 'Flotas', precio: 524.8, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267696/16_b3gic1.png`, especificaciones: 'Robusto, 4G LTE, Conectividad, GPS', Compatible: '' },
  { id: 'STRT25', name: 'TA22 TPS BLE', description: 'Sensor de presión y temperatura de las llantas.', categoria: 'ACCESORIO', activo: 'Flotas, Camion, Carga', precio: 454.399, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307217/STRT25.IMAGEN.153249_dj6aoo.png`, especificaciones: 'Presión, Temperatura, Llantas, BLE', Compatible: 'STRT18, STRT19, STRT20, STRT21, STRT22, STRT24, STRT2' },
  { id: 'STRT8', name: 'BOTÓN SOS', description: 'Botón de pánico: una pulsación y llega la alerta.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas, Carga', precio: 7996.8, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739268140/41_x9s0ix.png`, especificaciones: 'Alerta, Pánico, Compacto, Resistente', Compatible: 'STRT1, STRT2, STRT3, STRT18, STRT19, STRT20, STRT21, STRT22, STRT24' },
  { id: 'STRT50', name: 'JC450 DASHCAM ADAS', description: 'Dashcam con ADAS: vigila la vía y el comportamiento al volante.', categoria: 'ACCESORIO', activo: 'Carga, Camion, Flotas', precio: 1211128, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267695/13_l0jfyv.png`, especificaciones: '4G, Wi-Fi, ADAS, Grabación', Compatible: 'STRT2' },
  { id: 'STRT67', name: 'COBAN 102B', description: 'Rastreo compacto en tiempo real para personas y objetos de valor.', categoria: 'GPS', activo: 'Personas', precio: 76.799, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739269830/24_v7hcy7.png`, especificaciones: 'GSM, GPS, Compacto, Batería 1000 mAh, Botón de pánico', Compatible: '' },
  { id: 'STRT52', name: 'JC261 DASH CAM', description: 'Cámara frontal y de cabina para monitorear al conductor.', categoria: 'ACCESORIO', activo: 'Carga, Camion', precio: 679.93, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739267695/11_q3arho.png`, especificaciones: '4G LTE, Frontal, Cabina', Compatible: 'STRT21' },
  { id: 'STRT53', name: 'JC170 DMC', description: 'Cámara de monitoreo en tiempo real.', categoria: 'ACCESORIO', activo: 'Camion, Flotas', precio: 371.84, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739266142/68_nlxv3q.png`, especificaciones: 'Tiempo real, Monitoreo, Compacta, Fácil', Compatible: 'STRT21' },
  { id: 'STRT54', name: 'CI-01 CABIN CAM', description: 'Cámara para el interior de la cabina.', categoria: 'ACCESORIO', activo: 'Camion', precio: 148.74, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739266140/65_s7ksdb.png`, especificaciones: 'Cabina, Interior, Video', Compatible: 'STRT21' },
  { id: 'STRT66', name: 'COLLAR EV 201M', description: 'Collar con GPS para seguir a tu mascota en tiempo real.', categoria: 'GPS', activo: 'Mascotas', precio: 409.6, img: `https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739268446/23_h1izw5.png`, especificaciones: 'GPS, Tiempo real, Compacto, Resistente, Collar', Compatible: '' },
];

const ACTIVO_LEGACY: Record<string, ActivoId> = {
  carro: 'carro', moto: 'moto', camion: 'camion', carga: 'carga', flotas: 'flotas', personas: 'personas', mascotas: 'mascotas',
};

const lista = (s: string) =>
  s.split(',').map((v) => v.trim()).filter((v) => v && v.toLowerCase() !== 'no compatible');

function construirCatalogo(items: LegacyItem[]): Record<string, Dispositivo> {
  const base = items.map((i) => ({
    id: i.id,
    nombre: i.name,
    descripcion: i.description,
    categoria: i.categoria === 'GPS' ? 'GPS' : 'ACCESORIO',
    activos: lista(i.activo).map((a) => ACTIVO_LEGACY[a.toLowerCase()]).filter(Boolean),
    precio: normalizarPrecio(i.precio),
    imagen: i.img,
    specs: lista(i.especificaciones),
    compatibles: lista(i.Compatible),
  })) as Dispositivo[];
  // Compatibilidad en ambos sentidos: si A dice que funciona con B, B funciona con A.
  for (const d of base) {
    for (const otro of d.compatibles) {
      const o = base.find((x) => x.id === otro);
      if (o && !o.compatibles.includes(d.id)) o.compatibles.push(d.id);
    }
  }
  return Object.fromEntries(base.map((d) => [d.id, d]));
}

export const CATALOGO = construirCatalogo(LEGACY);

/** Un accesorio funciona si es compatible con alguno de los rastreadores elegidos. */
export function esCompatible(dispositivo: Dispositivo, rastreadores: Dispositivo[]): boolean {
  if (dispositivo.categoria === 'GPS') return true;
  return rastreadores.some((r) => r.compatibles.includes(dispositivo.id));
}

/** Requisitos de los productos legacy (igual que la migración V8). */
export const REQUIERE_LEGACY: Record<string, string[]> = { strt2: ['strt10'], strt3: ['strt10'], strt21: ['strt10'] };

/**
 * Productos de espacios: control de acceso (V3) y MOCK de la V8, con precios de referencia. Respaldo local de la API:
 * deben coincidir con backend/src/main/resources/db/migration/V3 y V8.
 */
const eqMock = (slug: string, nombre: string, categoria: string, activos: string, precio: number, descripcion: string, specs: string, requiere = '', origen = 'mock'): Equipo => ({
  slug, nombre, descripcion, categoria, activos: activos ? activos.split(',') : [], precio, imagen: '', specs: specs.split(','),
  compatibles: [], requiere: requiere ? requiere.split(',') : [], origen,
});
export const CATALOGO_ESPACIOS: Equipo[] = [
  eqMock('strt100', 'KIT ELECTROIMÁN CON CONTROL REMOTO', 'ACCESO', 'casa,apartamento,negocio', 349900, 'Abre la puerta con el control remoto o con el botón de salida. Incluye electroimán de 280 kg, receptor, 2 controles, botón de salida y fuente de 12 V.', '280 kg (600 lb),12 V,2 controles remotos,Botón de salida,Fuente incluida', '', 'dropi'),
  eqMock('strt101', 'KIT TECLADO Y TARJETAS + ELECTROIMÁN', 'ACCESO', 'casa,apartamento,negocio', 299900, 'Abre con clave, tarjeta o llavero. Incluye teclado RFID, llaveros, electroimán de 280 kg, botón de salida y fuente de 12 V.', 'Teclado RFID,Llaveros de proximidad,280 kg (600 lb),Botón de salida,Fuente incluida', '', 'dropi'),
  eqMock('strt102', 'CONTROL REMOTO ADICIONAL', 'ACCESO', 'casa,apartamento,negocio', 34900, 'Control extra para el kit de electroimán: uno para cada persona que entra.', 'Inalámbrico,Llavero,Pila incluida', 'strt100', 'dropi'),
  eqMock('strt202', 'FUENTE DE PODER 12 V 2 A', 'COMPLEMENTO', '', 39900, 'Alimenta el teleportero o la cerradura desde un tomacorriente.', '12 V,2 A,Bivoltio'),
  eqMock('strt205', 'MEMORIA MICROSD 64 GB', 'COMPLEMENTO', '', 39900, 'Guarda las grabaciones de la cámara cuando no hay internet.', '64 GB,Clase 10,Grabación continua'),
  eqMock('strt200', 'CERRADURA ELECTRÓNICA HUELLA Y CLAVE', 'CERRADURA', 'casa,apartamento,negocio', 459900, 'Abre con huella, clave, tarjeta o desde el celular. Trae llave mecánica de respaldo.', 'Huella,Clave,Tarjeta,App,Llave de respaldo'),
  eqMock('strt201', 'TELEPORTERO WIFI PANTALLA 7"', 'TELEPORTERO', 'casa,apartamento,negocio', 389900, 'Mira y habla con quien timbra y abre la puerta desde adentro o desde el celular.', 'Pantalla 7",Wifi,App,Apertura remota', 'strt202'),
  eqMock('strt203', 'CÁMARA WIFI INTERIOR 360°', 'CAMARA', 'casa,apartamento,negocio', 129900, 'Gira para ver toda la sala; te avisa si detecta movimiento o llanto.', '360°,Full HD,Visión nocturna,Audio de dos vías', 'strt205'),
  eqMock('strt204', 'CÁMARA WIFI EXTERIOR 2K', 'CAMARA', 'casa,apartamento,negocio', 219900, 'Vigila la entrada día y noche, resiste lluvia y te avisa por movimiento.', '2K,IP66,Visión nocturna a color,Alertas', 'strt205'),
  eqMock('strt206', 'SENSOR DE PUERTA Y VENTANA WIFI', 'SENSOR', 'casa,apartamento,negocio', 49900, 'Te avisa en el celular cuando se abre una puerta o ventana.', 'Wifi,Pila 1 año,Alerta al abrir'),
  eqMock('strt211', 'PANEL DE ALARMA WIFI Y GSM', 'ALARMA', 'finca,casa,negocio', 389900, 'El cerebro de la alarma: recibe los sensores, activa la sirena y te llama o avisa al celular.', 'Wifi,GSM,Batería de respaldo,App'),
  eqMock('strt210', 'SENSOR DE MOVIMIENTO EXTERIOR', 'SENSOR', 'finca', 149900, 'Detecta personas en potreros, corrales y bodegas sin dispararse con animales pequeños.', 'Exterior IP65,12 m,Inmune a mascotas de 25 kg', 'strt211'),
  eqMock('strt212', 'SIRENA EXTERIOR 110 dB', 'ALARMA', 'finca,casa,negocio', 89900, 'Suena fuerte y con luz cuando la alarma se dispara.', '110 dB,Estrobo,Exterior', 'strt211'),
  eqMock('strt213', 'CÁMARA SOLAR 4G', 'CAMARA', 'finca', 549900, 'Vigila la finca sin cables ni wifi: panel solar y SIM 4G.', 'Panel solar,4G,2K,Visión nocturna', 'strt205'),
];

function desdeLocal(d: Dispositivo): Producto {
  const slug = d.id.toLowerCase();
  return { ...d, slug, compatibles: d.compatibles.map((c) => c.toLowerCase()), requiere: REQUIERE_LEGACY[slug] ?? [], medios: [], disponibilidad: 'BAJO PEDIDO', bajoPedido: true };
}

/** Catálogo de prueba con la forma que entrega la API. */
export const CATALOGO_LOCAL: Producto[] = [
  ...Object.values(CATALOGO).map(desdeLocal),
  ...CATALOGO_ESPACIOS.map((e) => ({ ...e, medios: [], disponibilidad: 'BAJO PEDIDO', bajoPedido: true })),
];
