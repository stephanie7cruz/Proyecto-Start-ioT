/**
 * Datos del configurador "Arma tu kit".
 * Catálogo legacy (legacy-html/Template/data.json, mismo origen que la migración V2), planes y reglas del legacy.
 * El configurador usa el catálogo de la API (/api/tienda/productos); este local es el respaldo y el prerender.
 * Espacios y objetivos: ESCENAS. Los puntos se ubican sobre las ilustraciones de <sio-escena> (lienzo 800×400).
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
  return 'Va conectado a la energía del vehículo: lo instala un técnico (costo aparte).';
}

/** Voltaje de operación si viene en las especificaciones (p. ej. "9-90 V"). */
export function voltaje(d: Dispositivo): string | null {
  return d.specs.find((s) => /\d\s*(-|a)\s*\d+\s*v$/i.test(s)) ?? null;
}

// ── Qué proteges ─────────────────────────────────────────────────

export type Grupo = 'vehiculo' | 'espacio' | 'personal';

export interface Activo {
  id: ActivoId;
  nombre: string;
  icono: string;
  frase: string;
  grupo: Grupo;
}

export const ACTIVOS: Activo[] = [
  { id: 'carro', nombre: 'Carro', icono: 'directions_car', grupo: 'vehiculo', frase: 'Protege a tu familia y tu inversión.' },
  { id: 'moto', nombre: 'Moto', icono: 'two_wheeler', grupo: 'vehiculo', frase: 'Sabes dónde está, siempre.' },
  { id: 'camion', nombre: 'Camión', icono: 'local_shipping', grupo: 'vehiculo', frase: 'Cada ruta, cada parada, en tiempo real.' },
  { id: 'carga', nombre: 'Carga', icono: 'inventory_2', grupo: 'vehiculo', frase: 'Tu mercancía, ubicada de punta a punta.' },
  { id: 'flotas', nombre: 'Flotas', icono: 'airport_shuttle', grupo: 'vehiculo', frase: 'Toda tu flota en una sola pantalla.' },
  { id: 'casa', nombre: 'Casa', icono: 'home', grupo: 'espacio', frase: 'Tu puerta y tu entrada, en el celular.' },
  { id: 'negocio', nombre: 'Oficina o local', icono: 'storefront', grupo: 'espacio', frase: 'Controla quién entra y mira tu negocio en vivo.' },
  { id: 'personas', nombre: 'Personas', icono: 'groups', grupo: 'personal', frase: 'Tu equipo y tu familia, siempre ubicados.' },
  { id: 'mascotas', nombre: 'Mascotas', icono: 'pets', grupo: 'personal', frase: 'Que nunca se pierdan.' },
];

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

// ── Qué quieres lograr: cada objetivo es un punto de la escena ────────────

export interface Objetivo {
  id: string;
  /** Lo que logras, con el verbo al frente. */
  titulo: string;
  /** Qué hace, en una frase. */
  detalle: string;
  /** Dónde se instala. */
  donde: string;
  icono: string;
  /** Posición del punto en la escena, en % del lienzo 800×400. */
  x: number;
  y: number;
  /** Equipos curados, en orden de recomendación… */
  slugs?: string[];
  /** …o cualquier equipo publicado de estas categorías para este espacio. */
  categorias?: string[];
  /** Prefiere equipos que mencionen esta palabra (p. ej. "exterior"). */
  palabra?: string;
  /** Siempre incluido (el rastreador del vehículo). */
  base?: boolean;
  /** Necesita un rastreador compatible para funcionar. */
  requiereRastreador?: boolean;
  /** El usuario elige cuántas unidades (cámaras, puertas, llantas…). */
  cantidad?: boolean;
}

const rastreo = (x: number, y: number, slugs: string[], donde: string, detalle: string): Objetivo => ({
  id: 'rastreo', titulo: 'Verlo en el mapa', detalle, donde, icono: 'satellite_alt', x, y, slugs, base: true,
});
const sos = (x: number, y: number, donde: string): Objetivo => ({
  id: 'sos', titulo: 'Pedir ayuda con un botón', detalle: 'Una pulsación y la alerta llega a tu celular y a tus contactos.',
  donde, icono: 'sos', x, y, slugs: ['strt8'], requiereRastreador: true,
});
const audio = (x: number, y: number): Objetivo => ({
  id: 'audio', titulo: 'Escuchar la cabina', detalle: 'Escuchas lo que pasa dentro cuando lo necesitas.',
  donde: 'En el techo de la cabina', icono: 'mic', x, y, slugs: ['strt9'], requiereRastreador: true,
});
const corte = (x: number, y: number): Objetivo => ({
  id: 'corte', titulo: 'Apagarlo a distancia', detalle: 'Cortas el encendido desde el celular si te lo roban.',
  donde: 'Junto al encendido, oculto', icono: 'power_settings_new', x, y, categorias: ['CORTE'], requiereRastreador: true,
});
const camarasVia = (x: number, y: number, slugs: string[]): Objetivo => ({
  id: 'camaras', titulo: 'Ver la vía y al conductor', detalle: 'Video en vivo y grabación de cada evento.',
  donde: 'En el parabrisas y la cabina', icono: 'videocam', x, y, slugs, requiereRastreador: true, cantidad: true,
});
const llantas = (x: number, y: number): Objetivo => ({
  id: 'llantas', titulo: 'Vigilar las llantas', detalle: 'Te avisa si una llanta pierde presión o se calienta antes de que falle.',
  donde: 'Un sensor por llanta', icono: 'tire_repair', x, y, slugs: ['strt25'], requiereRastreador: true, cantidad: true,
});
const acceso = (titulo: string, detalle: string): Objetivo => ({
  id: 'acceso', titulo, detalle, donde: 'Puerta principal', icono: 'door_front', x: 50, y: 74, categorias: ['ACCESO'], cantidad: true,
});
const camExterior = (x: number, y: number, titulo: string): Objetivo => ({
  id: 'camara-exterior', titulo, detalle: 'Cámara exterior con visión nocturna y aviso de movimiento al celular.',
  donde: 'Fachada y entrada', icono: 'videocam', x, y, categorias: ['CAMARA'], palabra: 'exterior', cantidad: true,
});
const camInterior = (x: number, y: number, titulo: string): Objetivo => ({
  id: 'camara-interior', titulo, detalle: 'Cámara interior para ver en vivo y revisar grabaciones.',
  donde: 'Dentro, en una esquina alta', icono: 'nest_cam_indoor', x, y, categorias: ['CAMARA'], palabra: 'interior', cantidad: true,
});
const alarma = (x: number, y: number): Objetivo => ({
  id: 'alarma', titulo: 'Recibir una alarma si alguien entra', detalle: 'Sensores en puertas y ventanas con sirena y aviso al celular.',
  donde: 'Puertas y ventanas', icono: 'notifications_active', x, y, categorias: ['ALARMA'], cantidad: true,
});

/** Objetivos de cada espacio del configurador (personas y mascotas van directo a la tienda). */
export const ESCENAS: Partial<Record<ActivoId, Objetivo[]>> = {
  carro: [
    rastreo(70, 52, ['strt3', 'strt6', 'strt7', 'strt4'], 'Oculto bajo el tablero',
      'Ves tu carro en el mapa en tiempo real y recibes alertas en el celular.'),
    sos(56, 66, 'Al alcance del conductor, oculto'),
    audio(46, 40),
    corte(84, 62),
  ],
  moto: [
    rastreo(38, 50, ['strt3', 'strt6'], 'Bajo el asiento', 'Sabes dónde está tu moto siempre y recibes alertas en el celular.'),
    corte(68, 46),
  ],
  camion: [
    rastreo(52, 71, ['strt21', 'strt2', 'strt3'], 'En el chasis o la cabina',
      'Sigues cada ruta y cada parada, y recibes alertas de desvío o desconexión.'),
    camarasVia(84, 46, ['strt50', 'strt52', 'strt53', 'strt54']),
    sos(76, 63, 'Al alcance del conductor'),
    audio(77, 36),
    llantas(34.5, 76),
  ],
  carga: [
    rastreo(38, 46, ['strt4', 'strt5', 'strt17', 'strt21'], 'Dentro de la carga', 'Ubicas la mercancía aunque la separen del vehículo.'),
    camarasVia(87, 47, ['strt50', 'strt52']),
    sos(81, 63, 'En la cabina'),
    llantas(24, 76.5),
  ],
  flotas: [
    rastreo(52, 64, ['strt21', 'strt20', 'strt22', 'strt24'], 'En el chasis o la cabina',
      'Cada vehículo de tu flota en el mapa, con alertas y reportes.'),
    {
      id: 'candados', titulo: 'Saber cuándo se abre el contenedor', detalle: 'Candado con GPS y carga solar en cada puerta.',
      donde: 'Puertas traseras', icono: 'lock', x: 20, y: 52, slugs: ['strt18', 'strt19'], cantidad: true,
    },
    camarasVia(80, 42, ['strt50', 'strt53']),
    sos(70, 62, 'Al alcance del conductor'),
    audio(62, 30),
    llantas(29, 75),
  ],
  casa: [
    acceso('Abrir la puerta sin llaves', 'Electroimán con lector, teclado o app: abres desde el celular y sabes quién entró.'),
    camExterior(75, 47, 'Ver tu entrada desde el celular'),
    camInterior(34.5, 64, 'Vigilar el interior'),
    alarma(65.5, 64),
  ],
  negocio: [
    acceso('Controlar quién entra', 'Electroimán con lector de tarjeta o huella y registro de cada ingreso.'),
    camExterior(83, 37, 'Vigilar la fachada'),
    camInterior(30, 72, 'Ver la caja y la bodega'),
    alarma(70, 72),
  ],
};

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

/** Equipos que sirven para un objetivo en este espacio, en orden de recomendación. */
export function candidatos(o: Objetivo, activo: ActivoId, catalogo: Equipo[]): Equipo[] {
  if (o.slugs) return o.slugs.map((s) => catalogo.find((p) => p.slug === s)).filter((p): p is Equipo => !!p);
  const lista = catalogo.filter(
    (p) => o.categorias!.includes(p.categoria) && (!p.activos.length || p.activos.includes(activo)),
  );
  if (!o.palabra) return lista;
  const con = lista.filter((p) => `${p.nombre} ${p.descripcion} ${p.specs.join(' ')}`.toLowerCase().includes(o.palabra!));
  return con.length ? con : lista;
}

/** Un accesorio funciona con el rastreador si cualquiera de los dos declara al otro compatible. */
export function funcionaCon(e: Equipo, gps: Equipo | undefined): boolean {
  if (e.categoria === 'GPS') return true;
  return !!gps && (gps.compatibles.includes(e.slug) || e.compatibles.includes(gps.slug));
}

/** Los rastreadores cableados necesitan el ramal de conexión (los OBD y de encendedor no). */
export function necesitaRamal(gps: Equipo | undefined): boolean {
  return !!gps && gps.compatibles.includes('strt10') && !/obd|plug and play/i.test(gps.specs.join(' '));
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
