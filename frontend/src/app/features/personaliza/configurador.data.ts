/**
 * Datos del configurador "Arma tu kit".
 * Catálogo, activos, planes y alertas salen del legacy (legacy-html/Template/data.json y
 * Index/indexPersonaliza.html). Las zonas se ubican sobre los círculos que ya traen las imágenes del legacy.
 * ponytail: catálogo local mientras el backend expone /api/tienda/productos; la forma no cambia al conectarlo.
 */

export type ActivoId = 'carro' | 'moto' | 'camion' | 'carga' | 'flotas' | 'personas' | 'mascotas';
export type PlanId = 'start' | 'starter' | 'enterprise';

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

export interface Zona {
  id: string;
  /** Qué va aquí. */
  titulo: string;
  /** Dónde se instala. */
  ubicacion: string;
  /** Qué ganas con esto, dicho en una frase. */
  uso: string;
  icono: string;
  /** Centro del círculo dibujado en la imagen, en % del ancho y del alto. */
  x: number;
  y: number;
  dispositivos: string[];
  /** Un solo equipo (el rastreador) o varios (cámaras, candados…). */
  multiple: boolean;
  /** Requiere un rastreador elegido para funcionar. */
  requiereRastreador: boolean;
}

export interface Activo {
  id: ActivoId;
  nombre: string;
  icono: string;
  frase: string;
  imagen: string;
  zonas: Zona[];
}

const CLD = 'https://res.cloudinary.com/dsr4y9xyl/image/upload';

/** Inserta transformaciones de Cloudinary (formato y calidad automáticos, ancho). */
export function cld(url: string, ancho: number): string {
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

/** Instalación según el tipo de equipo (texto para el usuario). */
export function instalacion(d: Dispositivo): string {
  const s = d.specs.join(' ').toLowerCase();
  if (s.includes('plug and play')) return 'Lo conectas tú en segundos al encendedor.';
  if (s.includes('obd')) return 'Lo conectas tú al puerto OBD, sin cables.';
  if (s.includes('collar')) return 'Se ajusta al collar de tu mascota.';
  if (d.activos.includes('personas')) return 'Lo llevas en el bolsillo, el bolso o la maleta.';
  return 'Instalación profesional, oculta y sin dañar el vehículo.';
}

/** Voltaje de operación si viene en las especificaciones (p. ej. "9-90 V"). */
export function voltaje(d: Dispositivo): string | null {
  return d.specs.find((s) => /\d\s*(-|a)\s*\d+\s*v$/i.test(s)) ?? null;
}

// ── Activos y zonas (centros de los círculos de cada imagen, 700×292) ─────────

const RASTREADOR = (x: number, y: number, ids: string[], ubicacion: string, uso: string): Zona => ({
  id: 'rastreador', titulo: 'Rastreador GPS', ubicacion, uso, icono: 'satellite_alt', x, y,
  dispositivos: ids, multiple: false, requiereRastreador: false,
});
const zona = (
  id: string, titulo: string, icono: string, x: number, y: number, ids: string[],
  ubicacion: string, uso: string, multiple = true,
): Zona => ({ id, titulo, icono, x, y, dispositivos: ids, ubicacion, uso, multiple, requiereRastreador: true });

export const ACTIVOS: Activo[] = [
  {
    id: 'carro', nombre: 'Carro', icono: 'directions_car', imagen: `${CLD}/v1739264947/5_la63bl.png`,
    frase: 'Protege a tu familia y tu inversión.',
    zonas: [
      RASTREADOR(90.9, 66.8, ['STRT3', 'STRT6', 'STRT7', 'STRT4'], 'Oculto bajo el tablero',
        'Ves tu carro en el mapa en tiempo real y recibes alertas en el celular.'),
      zona('energia', 'Conexión eléctrica', 'cable', 9.3, 17.8, ['STRT10'], 'A la batería, junto al motor',
        'Alimenta el rastreador directo de la batería: nunca se queda sin energía.'),
      zona('cabina', 'Audio de cabina', 'mic', 90.9, 18.8, ['STRT9'], 'En el techo de la cabina',
        'Escuchas lo que pasa dentro del carro cuando lo necesitas.'),
      zona('sos', 'Botón de pánico', 'sos', 9.3, 69.5, ['STRT8'], 'Al alcance del conductor, oculto',
        'Una pulsación y la alerta llega a tu celular y a tus contactos.'),
    ],
  },
  {
    id: 'moto', nombre: 'Moto', icono: 'two_wheeler', imagen: `${CLD}/v1739264943/6_lsntlw.png`,
    frase: 'Apágala desde el celular si te la roban.',
    zonas: [
      RASTREADOR(22.6, 21.2, ['STRT3', 'STRT6'], 'Bajo el asiento',
        'Sabes dónde está tu moto siempre y puedes apagarla a distancia.'),
      zona('energia', 'Conexión eléctrica', 'cable', 14.3, 64.4, ['STRT10'], 'A la batería, junto al motor',
        'Conecta el rastreador a la batería de forma segura y oculta.'),
    ],
  },
  {
    id: 'camion', nombre: 'Camión', icono: 'local_shipping', imagen: `${CLD}/v1739264944/7_slutxo.png`,
    frase: 'Cada ruta, cada parada, en tiempo real.',
    zonas: [
      RASTREADOR(91.1, 77, ['STRT21', 'STRT2', 'STRT3'], 'En el chasis o la cabina',
        'Sigues cada ruta y cada parada, y recibes alertas de desvío o desconexión.'),
      zona('camaras', 'Cámaras', 'videocam', 7.4, 21.2, ['STRT50', 'STRT52', 'STRT53', 'STRT54'], 'En el parabrisas y la cabina',
        'Ves la vía y al conductor en vivo, y guardas video de cada evento.'),
      zona('cabina', 'Cabina segura', 'sos', 7.1, 68.5, ['STRT8', 'STRT9'], 'Al alcance del conductor',
        'Botón de pánico y audio de cabina para reaccionar a tiempo.'),
      zona('energia', 'Conexión eléctrica', 'cable', 30, 80.5, ['STRT10'], 'Tablero de fusibles',
        'Alimenta los equipos de forma estable con el arnés correcto.'),
      zona('llantas', 'Llantas', 'tire_repair', 62.4, 82.2, ['STRT25'], 'En cada llanta',
        'Te avisa si una llanta pierde presión o se calienta antes de que falle.'),
    ],
  },
  {
    id: 'carga', nombre: 'Carga', icono: 'inventory_2', imagen: `${CLD}/v1739264944/8_o2prh9.png`,
    frase: 'Tu mercancía, ubicada de punta a punta.',
    zonas: [
      RASTREADOR(92.1, 15.4, ['STRT4', 'STRT5', 'STRT17', 'STRT21'], 'Dentro de la carga',
        'Ubicas la mercancía aunque la separen del vehículo.'),
      zona('camaras', 'Cámaras', 'videocam', 10.3, 32.5, ['STRT50', 'STRT52'], 'En el parabrisas',
        'Ves la vía y la cabina, y guardas video de cada evento.'),
      zona('sos', 'Botón de pánico', 'sos', 11.7, 79.8, ['STRT8'], 'En la cabina',
        'El conductor pide ayuda con una sola pulsación.'),
      zona('llantas', 'Llantas', 'tire_repair', 30, 81.5, ['STRT25'], 'En cada llanta',
        'Presión y temperatura de cada llanta, en vivo.'),
      zona('energia', 'Conexión eléctrica', 'cable', 46.4, 80.5, ['STRT10'], 'En el chasis',
        'Arnés para alimentar los equipos de forma segura.'),
    ],
  },
  {
    id: 'flotas', nombre: 'Flotas', icono: 'airport_shuttle', imagen: `${CLD}/v1739264946/9_mem2mw.png`,
    frase: 'Toda tu flota bajo control, en una sola pantalla.',
    zonas: [
      RASTREADOR(87.4, 70.9, ['STRT21', 'STRT20', 'STRT22', 'STRT24'], 'En el chasis o la cabina',
        'Cada vehículo de tu flota en el mapa, con alertas y reportes.'),
      zona('candados', 'Candados del contenedor', 'lock', 87.4, 23.3, ['STRT18', 'STRT19'], 'En las puertas del contenedor',
        'Sabes cuándo y dónde se abre cada puerta. Se cargan con el sol.'),
      zona('camaras', 'Cámaras', 'videocam', 10.7, 23.3, ['STRT50', 'STRT53'], 'En el parabrisas',
        'Video de la vía y del conductor para cada evento.'),
      zona('cabina', 'Cabina segura', 'sos', 10.7, 70.9, ['STRT8', 'STRT9'], 'Al alcance del conductor',
        'Botón de pánico y audio de cabina.'),
      zona('energia', 'Conexión eléctrica', 'cable', 29.3, 21.2, ['STRT10'], 'Tablero de fusibles',
        'Alimentación estable para todos los equipos.'),
      zona('llantas', 'Llantas', 'tire_repair', 29.3, 70.9, ['STRT25'], 'En cada llanta',
        'Presión y temperatura de cada llanta, en vivo.'),
    ],
  },
  {
    id: 'personas', nombre: 'Personas', icono: 'groups', imagen: `${CLD}/v1739264945/10_ues1f7.png`,
    frase: 'Tu equipo y tu familia, siempre ubicados.',
    zonas: [
      RASTREADOR(91, 46.2, ['STRT67', 'STRT1'], 'En el bolsillo, el bolso o la maleta',
        'Sabes dónde está y recibe ayuda con el botón de pánico.'),
    ],
  },
  {
    id: 'mascotas', nombre: 'Mascotas', icono: 'pets', imagen: `${CLD}/v1739264945/11_mfqnih.png`,
    frase: 'Que nunca se pierdan.',
    zonas: [
      RASTREADOR(87.4, 25.7, ['STRT66'], 'En el collar',
        'Ves dónde está tu mascota en tiempo real desde el celular.'),
    ],
  },
];

// ── Planes de rastreo (legacy: precio mensual por equipo GPS) ─────────────

export const PLANES: Record<PlanId, { nombre: string; mensual: number; para: string; alertas: string[] }> = {
  start: {
    nombre: 'Start', mensual: 20000, para: 'Para empezar a rastrear.',
    alertas: ['Botón SOS', 'Geocerca', 'Alerta de velocidad', 'Bloqueo de motor', 'Distancia de recorrido',
      'Reporte de paradas y tiempo detenido', 'Encendido y apagado'],
  },
  starter: {
    nombre: 'Starter', mensual: 25000, para: 'Para pequeñas y medianas empresas.',
    alertas: ['Botón SOS', 'Geocerca', 'Alerta de velocidad', 'Encendido y apagado', 'Entrega de pedidos',
      'Bloqueo de motor', 'Reporte de paradas y tiempo detenido', 'Desconexión de batería',
      'Velocidad en geocercas', 'Distancia de recorrido', 'Evento fuera de horario', 'Ingreso y salida de geocerca'],
  },
  enterprise: {
    nombre: 'Enterprise', mensual: 30000, para: 'Para flotas y operación logística.',
    alertas: ['Botón SOS', 'Geocerca', 'Alerta de velocidad', 'Control de encendido y apagado', 'Recogida y entrega',
      'Bloqueo de motor', 'Reporte de paradas y tiempo detenido', 'Desconexión de batería', 'Velocidad en geocercas',
      'Distancia de recorrido', 'Evento fuera de horario', 'Ingreso y salida de geocerca', 'Conducción brusca',
      'Mantenimiento', 'Exceso de velocidad', 'Vehículo fuera de ruta', 'Equipo sin reportar', 'Vehículo en marcha',
      'Anti-jamming', 'Ralentí', 'Enganche y desenganche del planchón', 'Accesorios y sensores',
      'Distancia entre vehículos'],
  },
};

export const SUSCRIPCIONES = [
  { meses: 0, label: 'Prueba' },
  { meses: 3, label: '3 meses' },
  { meses: 6, label: '6 meses' },
  { meses: 12, label: '1 año' },
] as const;

/**
 * Plan según las reglas del legacy (definirPlan de scriptPersonaliza.js), contando unidades GPS
 * reales (GPS por vehículo × vehículos) en vez de kits: flotas o más de 6 GPS → Enterprise;
 * camión/carga con 4 a 6 GPS → Starter; el resto → Start.
 */
export function definirPlan(totalGps: number, activo: ActivoId): PlanId {
  if (activo === 'flotas' || totalGps > 6) return 'enterprise';
  if ((activo === 'camion' || activo === 'carga') && totalGps >= 4) return 'starter';
  return 'start';
}
