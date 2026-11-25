/**
 * Datos del configurador "Arma tu kit".
 * Catálogo legacy (legacy-html/Template/data.json, mismo origen que la migración V2) y reglas del legacy.
 * Solo se vende hardware: no hay planes de rastreo (decisión del 22 nov 2026).
 * El configurador usa el catálogo de la API (/api/tienda/productos); este local es el respaldo y el prerender.
 * ACTIVOS: fotos reales (fotos.ts, con su crédito) y los puntos donde va cada equipo sobre la foto.
 */

export type ActivoId =
  | 'carro' | 'moto' | 'camion' | 'carga' | 'flotas' | 'casa' | 'apartamento' | 'finca' | 'negocio' | 'personas' | 'mascotas';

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

import { FOTOS, Foto, credito } from './fotos';

const CLD = 'https://res.cloudinary.com/dsr4y9xyl/image/upload';

/** Inserta transformaciones de Cloudinary (formato y calidad automáticos, ancho). Otras URL pasan tal cual. */
export function cld(url: string | null | undefined, ancho: number): string {
  // Producto sin foto todavía (se carga en /admin/catalogo): imagen neutra.
  if (!url) return '/img/sin-foto.svg';
  // Wikimedia sirve miniaturas en anchos estándar (500, 960, 1280…; otros dan 400) en la ruta (…/1280px-archivo.jpg).
  if (url.includes('/wikipedia/commons/thumb/')) return url.replace(/\/\d+px-/, '/' + (ancho <= 500 ? 500 : ancho <= 960 ? 960 : 1280) + 'px-');
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${ancho}/`);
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
  { id: 'STRT1', name: 'MEITRACK P88L', description: 'Mini rastreador personal.', categoria: 'GPS', activo: 'Personas', precio: 721067.01, img: `${CLD}/v1738307015/STRT1.IMAGEN.061611_xekhkg.png`, especificaciones: '0 A 30 V, IP68, Compacto, Ligero, Resistente', Compatible: 'No compatible' },
  { id: 'STRT2', name: 'PIONNER X101', description: 'Alertas de encendido, apagado y desconexión.', categoria: 'GPS', activo: 'Camion', precio: 332800.4, img: `${CLD}/v1739267693/5_rdykay.png`, especificaciones: 'Alertas, Compacto, GPS, Desconexión, Fácil', Compatible: '' },
  { id: 'STRT3', name: 'GPS VT08F', description: 'Rastreador GSM y GPS para motos, carros y camiones.', categoria: 'GPS', activo: 'Carro, Moto, Camion', precio: 153051.14, img: `${CLD}/v1738307011/STRT3.IMAGEN.055928_aprt3t.png`, especificaciones: 'GSM, GPS, Motocicletas, Compacto, Rastreo', Compatible: 'STRT9, STRT10' },
  { id: 'STRT4', name: 'VT03EF', description: 'Rastreador GPS compacto para la carga.', categoria: 'GPS', activo: 'Carga, Carro', precio: 262400.14, img: `${CLD}/v1739267696/15_x3hyfa.png`, especificaciones: 'GPS, Compacto, Carga, Resistente', Compatible: '' },
  { id: 'STRT5', name: 'VT03SF', description: 'Rastreador GPS compacto para la carga.', categoria: 'GPS', activo: 'Carga', precio: 318932.82, img: `${CLD}/v1738307203/STRT5.IMAGEN.060659_t7jl18.png`, especificaciones: 'GPS, Compacto, Carga, Resistente', Compatible: 'STRT9, STRT10' },
  { id: 'STRT6', name: 'OBD 6F PROTRACK', description: 'Se conecta al puerto OBD. Funciona en vehículos eléctricos.', categoria: 'GPS', activo: 'Carro, Moto', precio: 217599.78, img: `${CLD}/v1738307205/STRT6.IMAGEN.060120_stsw7m.png`, especificaciones: '9-90 V, Eléctricos, OBD, Compacto, Fácil', Compatible: 'STRT9, STRT10' },
  { id: 'STRT7', name: 'GPS CIGARRETE', description: 'Rastreador plug and play: va en el encendedor.', categoria: 'GPS', activo: 'Carro', precio: 224000.27, img: `${CLD}/v1738307204/STRT7.IMAGEN.055902_pkmcle.png`, especificaciones: '9-90 V, Plug and play, Fácil, Compacto, GPS', Compatible: '' },
  { id: 'STRT9', name: 'MIC SENSIBILIDAD', description: 'Micrófono de alta sensibilidad para escuchar la cabina.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas', precio: 15359.95, img: `${CLD}/v1738307205/STRT9.IMAGEN.192908_aoeqak.png`, especificaciones: 'Alta sensibilidad, Audio, Grabación, Compacto', Compatible: 'STRT2, STRT3, STRT18, STRT19, STRT20, STRT21, STRT22, STRT24' },
  { id: 'STRT10', name: 'RAMAL CONEXIÓN', description: 'Arnés para conectar el rastreador a la energía del vehículo.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas, Moto, Carga', precio: 19199.94, img: `${CLD}/v1738307253/STRT10.IMAGEN.151952_gm7jle.png`, especificaciones: 'Conexión, Compacto, Flexible, Fácil', Compatible: 'STRT2, STRT3, STRT18, STRT19, STRT20, STRT21' },
  { id: 'STRT17', name: 'KNIGHT X 100', description: 'Rastreador avanzado con GNSS, LTE, WiFi y BLE.', categoria: 'GPS', activo: 'Carga', precio: 544000, img: `${CLD}/v1738307210/STRT17.IMAGEN.061142_jsxcr4.png`, especificaciones: 'GNSS, LTE, WiFi, BLE, Avanzado', Compatible: 'STRT9, STRT10' },
  { id: 'STRT18', name: 'SOLARGUARD X200', description: 'Candado electrónico con GPS y energía solar.', categoria: 'GPS', activo: 'Flotas', precio: 1919999, img: `${CLD}/v1738307540/STRT18.IMAGEN.060901_xqvi8g.png`, especificaciones: 'GPS, Solar, Electrónico, Candado', Compatible: 'STRT9, STRT10' },
  { id: 'STRT19', name: 'SOLAR X 120', description: 'Cerradura electrónica con GPS y energía solar.', categoria: 'GPS', activo: 'Flotas', precio: 959999, img: `${CLD}/v1738307518/STRT19.IMAGEN.060919_xr3ixd.png`, especificaciones: 'GPS, Solar, Electrónica, Cerradura', Compatible: 'STRT9, STRT10' },
  { id: 'STRT20', name: 'SOLAR X 110', description: 'Rastreador GNSS y LTE para flotas.', categoria: 'GPS', activo: 'Flotas', precio: 831.999, img: `${CLD}/v1739267696/17_k4hbhs.png`, especificaciones: 'GNSS, LTE, Rastreador, Gestión', Compatible: 'STRT9, STRT10' },
  { id: 'STRT21', name: 'HEROX 100', description: 'Rastreador GPS con BLE y alertas precisas.', categoria: 'GPS', activo: 'Carga, Camion, Flotas', precio: 627.2, img: `${CLD}/v1738307570/STRT21.IMAGEN.055533_bpuihm.png`, especificaciones: 'GPS, BLE, Alertas, Preciso', Compatible: 'STRT9, STRT10' },
  { id: 'STRT22', name: 'TORCHX 110', description: 'Rastreador 4G con interfaz OBDII avanzada.', categoria: 'GPS', activo: 'Flotas', precio: 627.2, img: `${CLD}/v1739266187/4_gaaamc.png`, especificaciones: '4G, OBDII, Interfaz, Avanzado', Compatible: '' },
  { id: 'STRT24', name: 'WARRIORX 100', description: 'Rastreador robusto con conectividad 4G LTE.', categoria: 'GPS', activo: 'Flotas', precio: 524.8, img: `${CLD}/v1739267696/16_b3gic1.png`, especificaciones: 'Robusto, 4G LTE, Conectividad, GPS', Compatible: '' },
  { id: 'STRT25', name: 'TA22 TPS BLE', description: 'Sensor de presión y temperatura de las llantas.', categoria: 'ACCESORIO', activo: 'Flotas, Camion, Carga', precio: 454.399, img: `${CLD}/v1738307217/STRT25.IMAGEN.153249_dj6aoo.png`, especificaciones: 'Presión, Temperatura, Llantas, BLE', Compatible: 'STRT18, STRT19, STRT20, STRT21, STRT22, STRT24, STRT2' },
  { id: 'STRT8', name: 'BOTÓN SOS', description: 'Botón de pánico: una pulsación y llega la alerta.', categoria: 'ACCESORIO', activo: 'Carro, Camion, Flotas, Carga', precio: 7996.8, img: `${CLD}/v1739268140/41_x9s0ix.png`, especificaciones: 'Alerta, Pánico, Compacto, Resistente', Compatible: 'STRT1, STRT2, STRT3, STRT18, STRT19, STRT20, STRT21, STRT22, STRT24' },
  { id: 'STRT50', name: 'JC450 DASHCAM ADAS', description: 'Dashcam con ADAS: vigila la vía y el comportamiento al volante.', categoria: 'ACCESORIO', activo: 'Carga, Camion, Flotas', precio: 1211128, img: `${CLD}/v1739267695/13_l0jfyv.png`, especificaciones: '4G, Wi-Fi, ADAS, Grabación', Compatible: 'STRT2' },
  { id: 'STRT67', name: 'COBAN 102B', description: 'Rastreo compacto en tiempo real para personas y objetos de valor.', categoria: 'GPS', activo: 'Personas', precio: 76.799, img: `${CLD}/v1739269830/24_v7hcy7.png`, especificaciones: 'GSM, GPS, Compacto, Batería 1000 mAh, Botón de pánico', Compatible: '' },
  { id: 'STRT52', name: 'JC261 DASH CAM', description: 'Cámara frontal y de cabina para monitorear al conductor.', categoria: 'ACCESORIO', activo: 'Carga, Camion', precio: 679.93, img: `${CLD}/v1739267695/11_q3arho.png`, especificaciones: '4G LTE, Frontal, Cabina', Compatible: 'STRT21' },
  { id: 'STRT53', name: 'JC170 DMC', description: 'Cámara de monitoreo en tiempo real.', categoria: 'ACCESORIO', activo: 'Camion, Flotas', precio: 371.84, img: `${CLD}/v1739266142/68_nlxv3q.png`, especificaciones: 'Tiempo real, Monitoreo, Compacta, Fácil', Compatible: 'STRT21' },
  { id: 'STRT54', name: 'CI-01 CABIN CAM', description: 'Cámara para el interior de la cabina.', categoria: 'ACCESORIO', activo: 'Camion', precio: 148.74, img: `${CLD}/v1739266140/65_s7ksdb.png`, especificaciones: 'Cabina, Interior, Video', Compatible: 'STRT21' },
  { id: 'STRT66', name: 'COLLAR EV 201M', description: 'Collar con GPS para seguir a tu mascota en tiempo real.', categoria: 'GPS', activo: 'Mascotas', precio: 409.6, img: `${CLD}/v1739268446/23_h1izw5.png`, especificaciones: 'GPS, Tiempo real, Compacto, Resistente, Collar', Compatible: '' },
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

/** Cómo se conecta según el tipo de equipo (texto para el usuario). Start IoT no hace instalaciones. */
export function instalacion(d: Dispositivo): string {
  const s = d.specs.join(' ').toLowerCase();
  if (s.includes('plug and play')) return 'Lo conectas tú en segundos al encendedor.';
  if (s.includes('obd')) return 'Lo conectas tú al puerto OBD, sin cables.';
  if (s.includes('collar')) return 'Se ajusta al collar de tu mascota.';
  if (d.activos.includes('personas')) return 'Lo llevas en el bolsillo, el bolso o la maleta.';
  return 'Va conectado a la energía del vehículo. Te llega con su manual paso a paso.';
}

/** Voltaje de operación si viene en las especificaciones (p. ej. "9-90 V"). */
export function voltaje(d: Dispositivo): string | null {
  return d.specs.find((s) => /\d\s*(-|a)\s*\d+\s*v$/i.test(s)) ?? null;
}

// ── Qué proteges (segmentos del configurador) ─────────────

export type Grupo = 'vehiculo' | 'espacio' | 'personal';

/** Punto de la foto (%, sobre el lienzo 16:9) donde va un equipo. */
export interface Punto {
  top: number;
  left: number;
}

export interface Activo {
  id: ActivoId;
  nombre: string;
  icono: string;
  frase: string;
  grupo: Grupo;
  /** Para el banner de segmentos: los modelos más vendidos y robados en Colombia que cubre. */
  modelos: string;
  imagen: string;
  /** Crédito que exige la licencia de la foto. */
  credito: string;
  /** object-position del encuadre 16:9. */
  pos: string;
  /** Un punto por equipo: puntos[0] = rastreador (vehículos); luego accesorios. Su número es el cupo del lienzo. */
  puntos: Punto[];
  /** Modelo 3D (frontend/public/3d/<modelo>.glb, generado con tools/modelos3d/generar.py). */
  modelo3d?: string;
}

/** Dónde va cada equipo en el modelo 3D (nombre del punto en puntos.json). Los GPS van en «gps». */
const ANCLAS: Record<string, string> = {
  strt9: 'microfono', strt10: 'bateria', strt8: 'sos', strt6: 'obd', strt7: 'gps',
  strt25: 'llantas', strt50: 'parabrisas', strt52: 'parabrisas', strt53: 'cabina', strt54: 'cabina',
  // Espacios: dónde va cada equipo en la casa, el local, la finca o el apartamento.
  strt100: 'puerta', strt101: 'teclado', strt102: 'puerta', strt200: 'cerradura', strt201: 'timbre',
  strt203: 'camara_int', strt204: 'camara_ext', strt206: 'sensor', strt210: 'sensor', strt211: 'panel',
  strt212: 'sirena', strt213: 'camara_ext',
};
/**
 * Si el producto no tiene punto propio (los de Dropi), va al primer punto de su tipo que exista en el modelo 3D:
 * una cámara va a la fachada en la casa y al parabrisas en el camión; un candado de moto, junto a la batería.
 */
const ANCLA_CATEGORIA: Record<string, string[]> = {
  ACCESO: ['puerta'], CERRADURA: ['cerradura', 'bateria'], TELEPORTERO: ['timbre'], SENSOR: ['sensor'],
  ALARMA: ['panel', 'sirena', 'bateria'], IA: ['panel', 'camara_int', 'timbre'], ACCESORIO: ['obd', 'cabina', 'bateria'],
  CAMARA: ['camara_ext', 'parabrisas', 'camara_int', 'microfono'], GPS: ['gps', 'collar', 'bolsillo'],
};
const INTERIOR = /bombillo|interior|interna|360|astronauta|rob[oó]tica|mini c[aá]mara/i;
/** Puntos candidatos del equipo, del más específico al general. */
export function anclasDe(e: Equipo): string[] {
  if (ANCLAS[e.slug]) return [ANCLAS[e.slug]];
  const base = ANCLA_CATEGORIA[e.categoria] ?? [];
  const lista = e.categoria === 'CAMARA' && INTERIOR.test(e.nombre) ? ['camara_int', ...base] : base;
  return [...lista, 'gps'];
}
/** Punto del equipo en un modelo (los que el modelo tiene); sin modelo, el primero. */
export const anclaDe = (e: Equipo, disponibles?: string[]) =>
  anclasDe(e).find((a) => !disponibles || disponibles.includes(a)) ?? 'gps';

const foto = (f: Foto) => ({ imagen: f.src, credito: credito(f) });

export const ACTIVOS: Activo[] = [
  {
    id: 'carro', nombre: 'Carro', icono: 'directions_car', grupo: 'vehiculo', frase: 'Protege a tu familia y tu inversión.',
    modelos: 'Mazda CX-30, Chevrolet Onix, Renault Duster, Kia Picanto, Toyota Corolla Cross',
    ...foto(FOTOS.carro), pos: '50% 90%', modelo3d: 'carro',
    puntos: [{ top: 36, left: 52 }, { top: 24, left: 60 }, { top: 62, left: 24 }, { top: 30, left: 47 }],
  },
  {
    id: 'moto', nombre: 'Moto', icono: 'two_wheeler', grupo: 'vehiculo', frase: 'Sabes dónde está, siempre.',
    modelos: 'Bajaj Pulsar NS, Yamaha NMAX, AKT, Honda CB 190',
    ...foto(FOTOS.pulsar), pos: '50% 75%', modelo3d: 'moto',
    puntos: [{ top: 32, left: 40 }, { top: 52, left: 52 }],
  },
  {
    id: 'camion', nombre: 'Camión', icono: 'local_shipping', grupo: 'vehiculo', frase: 'Cada ruta, cada parada, en tiempo real.',
    modelos: 'Chevrolet NHR, Isuzu NPR, Foton, JAC',
    ...foto(FOTOS.nhr), pos: '50% 95%', modelo3d: 'camion',
    puntos: [{ top: 40, left: 47 }, { top: 26, left: 40 }, { top: 62, left: 44 }, { top: 45, left: 55 }, { top: 74, left: 33 }, { top: 22, left: 47 }],
  },
  {
    id: 'carga', nombre: 'Carga', icono: 'inventory_2', grupo: 'vehiculo', frase: 'Tu mercancía, ubicada de punta a punta.',
    modelos: 'Tractocamiones, carrocerías y contenedores',
    ...foto(FOTOS.carga), pos: '50% 60%', modelo3d: 'carga',
    puntos: [{ top: 50, left: 18 }, { top: 42, left: 12 }, { top: 55, left: 30 }, { top: 48, left: 22 }, { top: 77, left: 56 }, { top: 38, left: 60 }],
  },
  {
    id: 'flotas', nombre: 'Flotas', icono: 'airport_shuttle', grupo: 'vehiculo', frase: 'Toda tu flota en una sola pantalla.',
    modelos: 'Flotas de camiones, furgones y motos de reparto',
    ...foto(FOTOS.flotas), pos: '50% 60%', modelo3d: 'flotas',
    puntos: [{ top: 45, left: 26 }, { top: 58, left: 26 }, { top: 45, left: 70 }, { top: 58, left: 70 }, { top: 84, left: 22 }, { top: 84, left: 74 }],
  },
  {
    id: 'casa', nombre: 'Casa', icono: 'home', grupo: 'espacio', frase: 'Tu puerta y tu entrada, en el celular.',
    modelos: 'Puerta principal, garaje y patio',
    // Foto: Salman Saqib (Unsplash License).
    imagen: 'https://images.unsplash.com/photo-1706808849777-96e0d7be3bb7?w=1600&h=900&fit=crop&fm=jpg&q=75',
    credito: 'Foto: Salman Saqib · Unsplash', pos: '50% 60%', modelo3d: 'casa',
    puntos: [{ top: 47, left: 44 }, { top: 58, left: 54 }, { top: 58, left: 50 }, { top: 56, left: 47 }, { top: 52, left: 57 }, { top: 32, left: 70 }, { top: 35, left: 30 }, { top: 46, left: 38 }, { top: 40, left: 60 }, { top: 28, left: 50 }],
  },
  {
    id: 'apartamento', nombre: 'Apartamento', icono: 'apartment', grupo: 'espacio', frase: 'Mira quién llega, estés donde estés.',
    modelos: 'Puerta del apartamento, portería y parqueadero',
    ...foto(FOTOS.apartamento), pos: '50% 60%', modelo3d: 'apartamento',
    puntos: [{ top: 55, left: 38 }, { top: 48, left: 60 }, { top: 70, left: 45 }, { top: 62, left: 52 }, { top: 58, left: 66 }, { top: 40, left: 80 }, { top: 45, left: 30 }, { top: 66, left: 28 }, { top: 35, left: 55 }, { top: 75, left: 62 }],
  },
  {
    id: 'finca', nombre: 'Finca', icono: 'cottage', grupo: 'espacio', frase: 'Tu finca vigilada aunque estés lejos.',
    modelos: 'Portón, casa principal, corrales y bodegas',
    ...foto(FOTOS.finca), pos: '50% 50%', modelo3d: 'finca',
    puntos: [{ top: 70, left: 25 }, { top: 48, left: 36 }, { top: 32, left: 55 }, { top: 40, left: 70 }],
  },
  {
    id: 'negocio', nombre: 'Oficina o local', icono: 'storefront', grupo: 'espacio', frase: 'Controla quién entra y mira tu negocio en vivo.',
    modelos: 'Entrada, caja, bodega y oficinas',
    // Foto: Unsplash (Unsplash License).
    imagen: 'https://images.unsplash.com/photo-1673551799281-3a08f4dba4f5?w=1600&h=900&fit=crop&crop=focalpoint&fp-x=0.55&fp-y=0.55&fm=jpg&q=75',
    credito: 'Foto: Unsplash', pos: '50% 55%', modelo3d: 'edificio',
    puntos: [{ top: 25, left: 38 }, { top: 55, left: 34 }, { top: 50, left: 40 }, { top: 52, left: 45 }, { top: 45, left: 31 }, { top: 20, left: 70 }, { top: 35, left: 55 }, { top: 60, left: 60 }, { top: 30, left: 25 }, { top: 70, left: 50 }],
  },
  {
    id: 'personas', nombre: 'Personas', icono: 'groups', grupo: 'personal', frase: 'Tu equipo en ruta, visita por visita.',
    modelos: 'Vendedores TAT, impulsadoras y mercaderistas',
    ...foto(FOTOS.u_vendedoras), pos: '50% 45%', modelo3d: 'persona',
    puntos: [{ top: 58, left: 38 }],
  },
  {
    id: 'mascotas', nombre: 'Mascotas', icono: 'pets', grupo: 'personal', frase: 'Que nunca se pierdan.',
    modelos: 'Perros sueltos en finca o en el barrio',
    ...foto(FOTOS.u_perro), pos: '50% 50%', modelo3d: 'perro',
    puntos: [{ top: 60, left: 66 }],
  },
];

/** Categorías del catálogo (columna producto.categoria). Las nuevas se cargan desde /admin/catalogo. */
export const CATEGORIAS: { value: string; label: string; corto: string }[] = [
  { value: 'GPS', label: 'Rastreadores GPS', corto: 'Rastreador GPS' },
  { value: 'ACCESORIO', label: 'Accesorios', corto: 'Accesorio' },
  { value: 'CAMARA', label: 'Cámaras', corto: 'Cámara' },
  { value: 'ACCESO', label: 'Control de acceso', corto: 'Control de acceso' },
  { value: 'TELEPORTERO', label: 'Teleporteros y videoporteros', corto: 'Teleportero' },
  { value: 'CERRADURA', label: 'Cerraduras electrónicas', corto: 'Cerradura electrónica' },
  { value: 'SENSOR', label: 'Sensores', corto: 'Sensor' },
  { value: 'COMPLEMENTO', label: 'Complementos', corto: 'Complemento' },
  { value: 'ALARMA', label: 'Alarmas', corto: 'Alarma' },
  { value: 'CORTE', label: 'Corte de motor', corto: 'Corte de motor' },
  { value: 'IA', label: 'Hogar inteligente e IA', corto: 'Hogar inteligente' },
  { value: 'MAS', label: 'Más productos', corto: 'Producto' },
];

/** Nombres de proveedor en MAYÚSCULAS → formato de oración (las siglas se conservan). */
export function nombreVisible(n: string): string {
  if (!n || n !== n.toUpperCase()) return n;
  const siglas = /^(GPS|NVR|DVR|HD|RFID|IP|WIFI|LED|SOS|GSM|USB|12V|4G|2K|OBD)$/;
  return n.toLowerCase().split(' ').map((p, i) => (siglas.test(p.toUpperCase()) ? p.toUpperCase() : i === 0 ? p.charAt(0).toUpperCase() + p.slice(1) : p)).join(' ');
}

export const nombreCategoria = (c: string) => CATEGORIAS.find((x) => x.value === c)?.corto ?? 'Equipo';

/** Producto del catálogo (forma mínima que usa el configurador; coincide con Producto de TiendaService). */
export interface Equipo {
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  activos: string[];
  precio: number;
  imagen: string;
  specs: string[];
  compatibles: string[];
  /** Slugs que necesita para funcionar (ramal, fuente, memoria, panel de alarma…): se agregan solos. */
  requiere: string[];
  /** dropi | mock (mock = de referencia hasta reemplazarlo por un producto de Dropi en /admin/catalogo). */
  origen?: string;
}

/** Producto del catálogo de favoritos de Dropi (V9 y DropiSync): slug «d» + id de Dropi. */
export const deDropi = (e: Equipo) => /^d\d+$/.test(e.slug);

/** Un accesorio funciona con el rastreador si cualquiera de los dos declara al otro compatible. */
export function funcionaCon(e: Equipo, gps: Equipo | undefined): boolean {
  // Los equipos que funcionan solos (cámaras, alarmas, candados de Dropi…) no dependen del rastreador.
  if (e.categoria === 'GPS' || (deDropi(e) && e.categoria !== 'CORTE')) return true;
  return !!gps && (gps.compatibles.includes(e.slug) || e.compatibles.includes(gps.slug));
}

/**
 * Rastreadores del activo (el botón ⟳ los recorre, como en el legacy). Primero el que más accesorios admite
 * sin pasarse de los círculos de la foto (`cupo`), para que el kit inicial se vea completo y ordenado.
 */
export function rastreadoresDe(activo: ActivoId, catalogo: Equipo[], cupo = Infinity): Equipo[] {
  const gps = catalogo.filter((p) => p.categoria === 'GPS' && p.activos.includes(activo));
  const n = new Map(gps.map((g) => [g.slug, accesoriosDe(activo, g, catalogo).length]));
  const puntaje = (g: Equipo) => (n.get(g.slug)! <= cupo ? n.get(g.slug)! : -1);
  return gps.sort((a, b) => puntaje(b) - puntaje(a));
}

/** Accesorios del activo que funcionan con el rastreador mostrado. */
export function accesoriosDe(activo: ActivoId, gps: Equipo | undefined, catalogo: Equipo[]): Equipo[] {
  return catalogo.filter((p) => p.categoria !== 'GPS' && p.activos.includes(activo) && funcionaCon(p, gps));
}

/**
 * Lo que se vende para cada espacio, en el orden en que se muestra. La finca no usa electroimán: usa sensores de
 * movimiento con su panel, sirena y cámara solar. Los complementos (fuentes, memorias) no se muestran: se agregan
 * solos cuando un equipo los necesita.
 */
export const CATEGORIAS_ESPACIO: Partial<Record<ActivoId, string[]>> = {
  casa: ['ACCESO', 'CERRADURA', 'TELEPORTERO', 'CAMARA', 'SENSOR', 'ALARMA', 'IA'],
  apartamento: ['CERRADURA', 'TELEPORTERO', 'CAMARA', 'SENSOR', 'ACCESO', 'ALARMA', 'IA'],
  negocio: ['ACCESO', 'CAMARA', 'CERRADURA', 'TELEPORTERO', 'SENSOR', 'ALARMA', 'IA'],
  finca: ['SENSOR', 'ALARMA', 'CAMARA'],
};

/** Equipos de un espacio; los sin "dónde se usa" sirven para todos. Por tipo y, dentro del tipo, el más completo primero. */
export function equiposDeEspacio(activo: ActivoId, catalogo: Equipo[]): Equipo[] {
  const orden = CATEGORIAS_ESPACIO[activo] ?? [];
  return catalogo
    .filter((p) => orden.includes(p.categoria) && (!p.activos.length || p.activos.includes(activo)))
    .sort((a, b) => orden.indexOf(a.categoria) - orden.indexOf(b.categoria) || b.precio - a.precio);
}

/** Lo que el equipo necesita para funcionar, con lo que a su vez necesita eso (sin repetir). */
export function requisitosDe(e: Equipo, catalogo: Equipo[], vistos = new Set<string>()): Equipo[] {
  const out: Equipo[] = [];
  for (const slug of e.requiere ?? []) {
    if (vistos.has(slug)) continue;
    vistos.add(slug);
    const r = catalogo.find((p) => p.slug === slug);
    if (r) out.push(r, ...requisitosDe(r, catalogo, vistos));
  }
  return out;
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
