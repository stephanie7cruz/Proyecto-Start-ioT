/**
 * Datos del configurador "Arma tu kit".
 * Catálogo legacy (legacy-html/Template/data.json, mismo origen que la migración V2), planes y reglas del legacy.
 * El configurador usa el catálogo de la API (/api/tienda/productos); este local es el respaldo y el prerender.
 * ACTIVOS: fotos y coordenadas del legacy (indexPersonaliza / scriptPersonaliza.js) para ubicar las tarjetas sobre la foto.
 */

export type ActivoId = 'carro' | 'moto' | 'camion' | 'carga' | 'flotas' | 'casa' | 'negocio' | 'personas' | 'mascotas';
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

const CLD = 'https://res.cloudinary.com/dsr4y9xyl/image/upload';

/** Inserta transformaciones de Cloudinary (formato y calidad automáticos, ancho). */
export function cld(url: string | null | undefined, ancho: number): string {
  // Producto sin foto todavía (se carga en /admin/catalogo): imagen neutra.
  if (!url) return '/img/sin-foto.svg';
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
  return 'Va conectado a la energía del vehículo: lo instala un técnico (costo aparte).';
}

/** Voltaje de operación si viene en las especificaciones (p. ej. "9-90 V"). */
export function voltaje(d: Dispositivo): string | null {
  return d.specs.find((s) => /\d\s*(-|a)\s*\d+\s*v$/i.test(s)) ?? null;
}

// ── Qué proteges (selector del configurador, igual al legacy) ─────────────

export type Grupo = 'vehiculo' | 'espacio' | 'personal';

/** Posición de una tarjeta sobre la foto, en % (las del legacy caen sobre los círculos de cada imagen). */
export interface Coord {
  top: number;
  left: number;
  /** Punto de instalación sobre la foto (%), para escenas cuya foto no trae líneas dibujadas. */
  punto?: { top: number; left: number };
}

export interface Activo {
  id: ActivoId;
  nombre: string;
  icono: string;
  frase: string;
  grupo: Grupo;
  /** Mensaje bajo el selector (copy del legacy, sin promesas que el catálogo no cumple). */
  mensaje: string;
  /** Foto del legacy (700×292) con los círculos donde van las tarjetas. Sin foto: tarjetas en un panel. */
  imagen?: string;
  /** coords[0] = rastreador; luego los accesorios compatibles en orden. */
  coords: Coord[];
}

export const ACTIVOS: Activo[] = [
  {
    id: 'carro', nombre: 'Carro', icono: 'directions_car', grupo: 'vehiculo', frase: 'Protege a tu familia y tu inversión.',
    mensaje: 'Diseña el sistema de seguridad perfecto para tu carro: ubícalo, rastréalo y contrólalo en tiempo real.',
    imagen: `${CLD}/v1739264947/5_la63bl.png`,
    coords: [{ top: 50, left: 3 }, { top: 50, left: 80 }, { top: 3, left: 80 }, { top: 0, left: 1 }],
  },
  {
    id: 'moto', nombre: 'Moto', icono: 'two_wheeler', grupo: 'vehiculo', frase: 'Sabes dónde está, siempre.',
    mensaje: 'Toma el control de tu moto: GPS preciso, alertas en tu celular y cada trayecto registrado.',
    imagen: `${CLD}/v1739264943/6_lsntlw.png`,
    coords: [{ top: 2, left: 13 }, { top: 49, left: 6 }],
  },
  {
    id: 'camion', nombre: 'Camión', icono: 'local_shipping', grupo: 'vehiculo', frase: 'Cada ruta, cada parada, en tiempo real.',
    mensaje: 'Optimiza la gestión de tu camión: ubica y rastrea cada ruta en tiempo real para mejorar la logística y la seguridad.',
    imagen: `${CLD}/v1739264944/7_slutxo.png`,
    coords: [{ top: 50, left: 2 }, { top: 50, left: 20 }, { top: 50, left: 80 }, { top: 50, left: 50 }, { top: 0, left: 80 }, { top: 0, left: 1 }],
  },
  {
    id: 'carga', nombre: 'Carga', icono: 'inventory_2', grupo: 'vehiculo', frase: 'Tu mercancía, ubicada de punta a punta.',
    mensaje: 'Maximiza la eficiencia de tus envíos: controla cada carga con rastreo satelital en tiempo real.',
    imagen: `${CLD}/v1739264944/8_o2prh9.png`,
    coords: [{ top: 1, left: 80 }, { top: 50, left: 40 }, { top: 50, left: 20 }, { top: 50, left: 0 }, { top: 0, left: 1 }, { top: 60, left: 20 }],
  },
  {
    id: 'flotas', nombre: 'Flotas', icono: 'airport_shuttle', grupo: 'vehiculo', frase: 'Toda tu flota en una sola pantalla.',
    mensaje: 'Gestiona tu flota con precisión: ubica y controla todos tus vehículos en tiempo real.',
    imagen: `${CLD}/v1739264946/9_mem2mw.png`,
    coords: [{ top: 5, left: 75 }, { top: 50, left: 5 }, { top: 0, left: 20 }, { top: 50, left: 80 }, { top: 1, left: 5 }, { top: 50, left: 20 }],
  },
  {
    id: 'casa', nombre: 'Casa', icono: 'home', grupo: 'espacio', frase: 'Tu puerta y tu entrada, en el celular.',
    mensaje: 'Abre la puerta de tu casa con control remoto, clave o tarjeta. Elige tu kit o pide una cotización.',
    // Foto: Salman Saqib (Unsplash License). Recorte 1400×584 centrado en la puerta.
    imagen: 'https://images.unsplash.com/photo-1706808849777-96e0d7be3bb7?w=1400&h=584&fit=crop&crop=focalpoint&fp-x=0.46&fp-y=0.62&fm=jpg&q=75',
    coords: [
      { top: 3, left: 1, punto: { top: 33, left: 46 } }, // electroimán en el marco de la puerta
      { top: 50, left: 1, punto: { top: 50, left: 42 } }, // teclado al lado de la puerta
      { top: 3, left: 85, punto: { top: 52, left: 50 } }, // control: abre la misma puerta
      { top: 50, left: 85 },
    ],
  },
  {
    id: 'negocio', nombre: 'Oficina o local', icono: 'storefront', grupo: 'espacio', frase: 'Controla quién entra y mira tu negocio en vivo.',
    mensaje: 'Controla quién entra a tu oficina o local: control remoto, clave o tarjeta. Elige tu kit o pide una cotización.',
    // Foto: Unsplash (Unsplash License). Recorte 1400×584 sobre la entrada de vidrio.
    imagen: 'https://images.unsplash.com/photo-1673551799281-3a08f4dba4f5?w=1400&h=584&fit=crop&crop=focalpoint&fp-x=0.55&fp-y=0.55&fm=jpg&q=75',
    coords: [
      { top: 3, left: 1, punto: { top: 19, left: 38 } }, // electroimán en el marco superior de la puerta de vidrio
      { top: 50, left: 1, punto: { top: 53, left: 34 } }, // teclado al lado de la manija
      { top: 3, left: 85, punto: { top: 47, left: 40 } }, // control: abre esa puerta
      { top: 50, left: 85 },
    ],
  },
  {
    id: 'personas', nombre: 'Personas', icono: 'groups', grupo: 'personal', frase: 'Tu equipo y tu familia, siempre ubicados.',
    mensaje: 'Protege a tu equipo: botón de pánico y rastreo en tiempo real para tus colaboradores y tu familia.',
    imagen: `${CLD}/v1739264945/10_ues1f7.png`,
    coords: [{ top: 25, left: 80 }],
  },
  {
    id: 'mascotas', nombre: 'Mascotas', icono: 'pets', grupo: 'personal', frase: 'Que nunca se pierdan.',
    mensaje: 'Cuida a tus peludos: rastréalos en tiempo real y asegúrate de que nunca se alejen de tu lado.',
    imagen: `${CLD}/v1739264945/11_mfqnih.png`,
    coords: [{ top: 1, left: 80 }],
  },
];

/** Portada del configurador antes de elegir (legacy: "Diseña tu kit GPS"). */
export const PORTADA = `${CLD}/v1739264946/4_dty70r.png`;

/** Categorías del catálogo (columna producto.categoria). Las nuevas se cargan desde /admin/catalogo. */
export const CATEGORIAS: { value: string; label: string; corto: string }[] = [
  { value: 'GPS', label: 'Rastreadores GPS', corto: 'Rastreador GPS' },
  { value: 'ACCESORIO', label: 'Accesorios', corto: 'Accesorio' },
  { value: 'CAMARA', label: 'Cámaras', corto: 'Cámara' },
  { value: 'ACCESO', label: 'Control de acceso', corto: 'Control de acceso' },
  { value: 'ALARMA', label: 'Alarmas y sensores', corto: 'Alarma y sensores' },
  { value: 'CORTE', label: 'Corte de motor', corto: 'Corte de motor' },
];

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
}

/** Un accesorio funciona con el rastreador si cualquiera de los dos declara al otro compatible. */
export function funcionaCon(e: Equipo, gps: Equipo | undefined): boolean {
  if (e.categoria === 'GPS') return true;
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

/** Equipos de casa u oficina (acceso, cámaras, alarmas); los sin "dónde se usa" sirven para ambos. Primero los kits completos (más caros). */
export function equiposDeEspacio(activo: ActivoId, catalogo: Equipo[]): Equipo[] {
  return catalogo
    .filter((p) => ['ACCESO', 'CAMARA', 'ALARMA'].includes(p.categoria) && (!p.activos.length || p.activos.includes(activo)))
    .sort((a, b) => b.precio - a.precio);
}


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
