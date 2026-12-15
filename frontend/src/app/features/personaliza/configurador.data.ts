/**
 * Datos del configurador "Arma tu kit".
 * Solo se vende hardware: no hay planes de rastreo (decisión del 22 nov 2026).
 * Los productos, nombres y precios vienen SOLO del feed del CRM (Apps Script `?action=productos`, IOT-CAT-03).
 * Aquí quedan la presentación (espacios, fotos y puntos de instalación sobre el modelo 3D) y filtros sobre esos datos.
 * ACTIVOS: fotos reales (fotos.ts, con su crédito) y los puntos donde va cada equipo sobre la foto.
 */

export type ActivoId =
  | 'carro' | 'moto' | 'camion' | 'carga' | 'flotas' | 'casa' | 'apartamento' | 'finca' | 'negocio' | 'personas' | 'mascotas';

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
  { value: 'PLATAFORMA', label: 'Plataforma y SIM', corto: 'Plataforma o SIM' },
  { value: 'MAS', label: 'Más productos', corto: 'Producto' },
];

// Vive en TiendaService: el nombre se normaliza una vez al leer el feed (IOT-KIT-01, prueba de usuario de QE).
export { nombreVisible } from '../../core/services/tienda.service';

export const nombreCategoria = (c: string) => CATEGORIAS.find((x) => x.value === c)?.corto ?? 'Equipo';

/**
 * Para qué sirve cada tipo de equipo. El feed no trae descripción y la ficha solo decía nombre y precio: «Meitrack
 * P88L» no le dice nada a quien no es técnico (prueba de usuario de QE, 2026-12-15). Es una frase por categoría, cierta
 * para cualquier equipo de ese tipo; no describe un modelo concreto.
 */
const PARA_QUE: Record<string, string> = {
  GPS: 'Te muestra en el celular dónde está, en tiempo real.',
  ACCESORIO: 'Se conecta a tu rastreador GPS y le suma una función.',
  CAMARA: 'Graba y te deja ver en vivo desde el celular.',
  ACCESO: 'Controla quién entra: tarjeta, huella o clave.',
  TELEPORTERO: 'Ves y hablas con quien llega a tu puerta.',
  CERRADURA: 'Abre la puerta sin llave.',
  SENSOR: 'Detecta lo que pasa (movimiento, una puerta abierta) y te avisa.',
  COMPLEMENTO: 'Otro equipo de tu kit lo necesita para funcionar.',
  ALARMA: 'Suena y te avisa cuando algo pasa.',
  CORTE: 'Bloquea el encendido del vehículo a distancia.',
  IA: 'Controla y automatiza tu espacio desde el celular.',
  PLATAFORMA: 'El servicio con el que ves tus equipos en la app.',
};
export const paraQue = (e: Equipo) => e.descripcion || PARA_QUE[e.categoria] || '';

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

/**
 * Producto de un catálogo grande sin compatibilidades declaradas: el feed del CRM (slug «prd-…»), antes los
 * favoritos de Dropi (slug «d» + id). El configurador los agrupa por tipo y muestra una opción a la vez.
 */
export const deDropi = (e: Equipo) => /^(d\d+|prd-)/.test(e.slug);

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
