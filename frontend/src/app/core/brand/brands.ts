/** Las 5 marcas del portal. Cada ruta declara la suya en `data.brand`. */
export type BrandId = 'startiot' | 'tienda' | 'start-ai' | 'agentwallet' | 'driveflow';

export type Tone = 'brand' | 'highlight' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface NavItem {
  label: string;
  link: string;
  fragment?: string;
  icon?: string;
  /** Activo solo con coincidencia exacta (p. ej. la raíz). */
  exact?: boolean;
}

export interface FooterPill {
  label: string;
  icon?: string;
  tone?: Tone;
  /** Punto de estado en vez de icono. */
  dot?: boolean;
}

export interface BrandConfig {
  id: BrandId;
  nombre: string;
  /** Wordmark en dos partes: la segunda va con el color de acento de la marca. */
  wordmark: [string, string];
  icono: string;
  /** Monograma en lugar de icono (DriveFlow). */
  monograma?: string;
  tagline: string;
  inicio: string;
  /** portal: header completo con buscador y carrito · subsite: producto del ecosistema con su propia nav. */
  tipo: 'portal' | 'subsite';
  nav: NavItem[];
  cta: NavItem;
  /** Acceso con contador en el header. `fuente` indica de dónde sale el número. */
  bolsa?: NavItem & { fuente: 'carrito' | 'propuesta' };
  buscador?: string;
  footer: {
    descripcion: string;
    pills: FooterPill[];
    columnas: { titulo: string; links: NavItem[] }[];
    confianza: FooterPill[];
  };
}

const ECOSISTEMA_LINKS: NavItem[] = [
  { label: 'Tienda de equipos', link: '/tienda' },
  { label: 'Automatiza tu negocio con IA', link: '/servicios' },
  { label: 'Controla tus finanzas', link: '/soluciones/edifica' },
  { label: 'Flotas de motos conectadas', link: '/soluciones/driveflow' },
  { label: 'Todas las soluciones', link: '/soluciones' },
];

const SOPORTE_LINKS: NavItem[] = [
  { label: 'Contacto y soporte', link: '/contacto' },
  { label: 'Seguimiento de pedido', link: '/pedido' },
  { label: 'Manuales de uso', link: '/manuales' },
  { label: 'Mi cuenta', link: '/cuenta' },
  { label: 'Términos y condiciones', link: '/legal/terminos' },
  { label: 'Privacidad y datos', link: '/legal/privacidad' },
];

/** Enlaces sueltos del nav; las líneas de negocio van en NAV_GRUPOS (menús desplegables). */
const PORTAL_NAV: NavItem[] = [{ label: 'Manuales', link: '/manuales' }];

const STARTIOT: BrandConfig = {
  id: 'startiot',
  nombre: 'Start IoT',
  wordmark: ['START', 'IOT'],
  icono: 'hub',
  tagline: 'Precision Telemetry',
  inicio: '/',
  tipo: 'portal',
  nav: PORTAL_NAV,
  cta: { label: 'Crea tu escudo', link: '/personaliza', icon: 'shield' },
  bolsa: { label: 'Carrito de compras', link: '/carrito', icon: 'shopping_bag', fuente: 'carrito' },
  buscador: 'Buscar GPS, cámara, sensor o SKU…',
  footer: {
    descripcion:
      'Rastreo GPS, control de acceso, sensores y automatización para tus vehículos, tu casa y tu empresa. Equipos listos para conectar, con su manual de uso y soporte en Colombia.',
    pills: [
      { label: 'Soporte técnico activo', tone: 'highlight', dot: true },
      { label: 'Pagos seguros', icon: 'lock', tone: 'neutral' },
    ],
    columnas: [
      {
        titulo: 'Equipos',
        links: [
          { label: 'Rastreo GPS', link: '/tienda/gps' },
          { label: 'Cámaras y dashcams', link: '/tienda/camara' },
          { label: 'Control de acceso', link: '/tienda/acceso' },
          { label: 'Accesorios y sensores', link: '/tienda/accesorio' },
          { label: 'Crea tu escudo', link: '/personaliza' },
        ],
      },
      { titulo: 'Soluciones', links: ECOSISTEMA_LINKS },
      { titulo: 'Soporte y legal', links: SOPORTE_LINKS },
    ],
    confianza: [
      { label: 'Garantía directa de fábrica', icon: 'verified_user', tone: 'highlight' },
      { label: 'Envíos nacionales', icon: 'local_shipping', tone: 'highlight' },
    ],
  },
};

export const BRANDS: Record<BrandId, BrandConfig> = {
  startiot: STARTIOT,

  // La tienda usa la misma estructura del portal; cambia la paleta y la etiqueta.
  tienda: { ...STARTIOT, id: 'tienda', nombre: 'Tienda Start IoT', tagline: 'Hardware homologado', icono: 'hub' },

  'start-ai': {
    id: 'start-ai',
    nombre: 'Start AI',
    wordmark: ['START', 'AI'],
    icono: 'memory',
    tagline: 'Intelligence & Automation',
    inicio: '/servicios',
    tipo: 'subsite',
    nav: [
      { label: 'Servicios', link: '/servicios', exact: true },
      { label: 'Catálogo de soluciones', link: '/products' },
      { label: 'Cotización', link: '/billing' },
    ],
    cta: { label: 'Agendar consultoría', link: '/contacto', icon: 'calendar_month' },
    bolsa: { label: 'Propuesta en curso', link: '/billing', icon: 'request_quote', fuente: 'propuesta' },
    footer: {
      descripcion:
        'Automatización de procesos, agentes de IA e integraciones a la medida de tu negocio, dentro del ecosistema Start IoT.',
      pills: [{ label: 'Agentes en línea', tone: 'success', dot: true }],
      columnas: [
        {
          titulo: 'Soluciones AI',
          links: [
            { label: 'Servicios', link: '/servicios' },
            { label: 'Catálogo de soluciones', link: '/products' },
            { label: 'Armar cotización', link: '/billing' },
          ],
        },
        { titulo: 'Ecosistema Start IoT', links: [{ label: 'Inicio Start IoT', link: '/' }, ...ECOSISTEMA_LINKS.slice(0, 4)] },
        { titulo: 'Soporte y legal', links: SOPORTE_LINKS },
      ],
      confianza: [{ label: 'Implementación acompañada', icon: 'support_agent', tone: 'highlight' }],
    },
  },

  agentwallet: {
    id: 'agentwallet',
    nombre: 'Edifica',
    wordmark: ['Edi', 'fica'],
    icono: 'account_balance_wallet',
    tagline: 'Cada cuenta en su fecha',
    inicio: '/soluciones/edifica',
    tipo: 'subsite',
    nav: [
      { label: 'Características', link: '/soluciones/edifica', fragment: 'caracteristicas' },
      { label: 'Cómo funciona', link: '/soluciones/edifica', fragment: 'como-funciona' },
      { label: 'Seguridad', link: '/soluciones/edifica', fragment: 'seguridad' },
      { label: 'Planes', link: '/soluciones/edifica', fragment: 'planes' },
    ],
    cta: { label: 'Probar gratis', link: '/soluciones/edifica', fragment: 'empezar', icon: 'arrow_forward' },
    footer: {
      descripcion:
        'Tus finanzas personales y de negocio en orden: presupuesto, obligaciones y flujo de caja con asistencia de IA.',
      pills: [{ label: 'Disponible', tone: 'success', dot: true }],
      columnas: [
        {
          titulo: 'Producto',
          links: [
            { label: 'Características', link: '/soluciones/edifica', fragment: 'caracteristicas' },
            { label: 'Cómo funciona', link: '/soluciones/edifica', fragment: 'como-funciona' },
            { label: 'Planes', link: '/soluciones/edifica', fragment: 'planes' },
          ],
        },
        { titulo: 'Ecosistema Start IoT', links: [{ label: 'Inicio Start IoT', link: '/' }, ...ECOSISTEMA_LINKS] },
        { titulo: 'Soporte y legal', links: SOPORTE_LINKS },
      ],
      confianza: [{ label: 'Datos cifrados', icon: 'lock', tone: 'highlight' }],
    },
  },

  driveflow: {
    id: 'driveflow',
    nombre: 'DriveFlow',
    wordmark: ['DRIVE', 'FLOW'],
    icono: 'route',
    monograma: 'DF',
    tagline: 'Movilidad conectada',
    inicio: '/soluciones/driveflow',
    tipo: 'subsite',
    nav: [
      { label: 'Experiencia móvil', link: '/soluciones/driveflow', fragment: 'experiencia' },
      { label: 'Para empresas', link: '/soluciones/driveflow', fragment: 'empresas' },
      { label: 'Tecnología', link: '/soluciones/driveflow', fragment: 'tecnologia' },
    ],
    cta: { label: 'Unirme a la waitlist', link: '/soluciones/driveflow', fragment: 'waitlist', icon: 'how_to_reg' },
    footer: {
      descripcion:
        'Movilidad conectada y telemetría para conductores y flotas, integrada al ecosistema Start IoT.',
      pills: [{ label: 'Beta privada', tone: 'warning', dot: true }],
      columnas: [
        {
          titulo: 'Plataforma',
          links: [
            { label: 'Experiencia móvil', link: '/soluciones/driveflow', fragment: 'experiencia' },
            { label: 'Gestión de flotas', link: '/soluciones/driveflow', fragment: 'empresas' },
            { label: 'Lista de espera', link: '/soluciones/driveflow', fragment: 'waitlist' },
          ],
        },
        { titulo: 'Ecosistema Start IoT', links: [{ label: 'Inicio Start IoT', link: '/' }, ...ECOSISTEMA_LINKS] },
        { titulo: 'Soporte y legal', links: SOPORTE_LINKS },
      ],
      confianza: [{ label: 'Datos cifrados', icon: 'lock', tone: 'highlight' }],
    },
  },
};

/** Orden del selector del ecosistema (barra superior). */
/** Opción de un menú del nav: título, para qué sirve, a dónde lleva y el color (marca) que toma. */
export interface NavOpcion {
  label: string;
  descripcion: string;
  link: string;
  fragment?: string;
  query?: Record<string, string>;
  icon: string;
  marca: BrandId;
}

/**
 * Menús del nav, iguales en todo el portal (no cambian con la ruta). Cada grupo usa el color de su línea
 * sin nombrarla: la marca solo pinta (data-brand), el texto dice qué resuelve.
 */
export const NAV_GRUPOS: { id: string; label: string; marca: BrandId; opciones: NavOpcion[] }[] = [
  {
    // Por lo que el cliente quiere proteger (intención), no por la línea de negocio.
    id: 'escudos',
    label: 'Escudos',
    marca: 'startiot',
    opciones: [
      { label: 'Carro y camioneta', descripcion: 'GPS, botón SOS y micrófono, en 3D', link: '/personaliza', query: { activo: 'carro' }, icon: 'directions_car', marca: 'startiot' },
      { label: 'Moto', descripcion: 'Que la moto con la que trabajas no se pierda', link: '/personaliza', query: { activo: 'moto' }, icon: 'two_wheeler', marca: 'startiot' },
      { label: 'Casa y apartamento', descripcion: 'Cerradura, teleportero y cámaras', link: '/personaliza', query: { activo: 'casa' }, icon: 'home', marca: 'startiot' },
      { label: 'Finca', descripcion: 'Sensores de movimiento, alarma y cámara solar', link: '/personaliza', query: { activo: 'finca' }, icon: 'cottage', marca: 'startiot' },
      { label: 'Tu perro', descripcion: 'Collar GPS si se suelta', link: '/personaliza', query: { activo: 'mascotas' }, icon: 'pets', marca: 'startiot' },
    ],
  },
  {
    id: 'tienda',
    label: 'Tienda',
    marca: 'startiot',
    opciones: [
      { label: 'Rastreadores GPS', descripcion: 'Carros, motos, camiones, personas y mascotas', link: '/tienda/gps', icon: 'my_location', marca: 'startiot' },
      { label: 'Cámaras', descripcion: 'Interior, exterior, solares y dashcams', link: '/tienda/camara', icon: 'videocam', marca: 'startiot' },
      { label: 'Control de acceso y cerraduras', descripcion: 'Electroimanes, teclados y cerraduras', link: '/tienda/acceso', icon: 'key', marca: 'startiot' },
      { label: 'Sensores y alarmas', descripcion: 'Puertas, movimiento, panel y sirena', link: '/tienda/sensor', icon: 'sensors', marca: 'startiot' },
      { label: 'Toda la tienda', descripcion: 'Envío a toda Colombia', link: '/tienda', icon: 'storefront', marca: 'startiot' },
    ],
  },
  {
    id: 'empresas',
    label: 'Empresas',
    marca: 'startiot',
    opciones: [
      { label: 'Flotas y logística', descripcion: 'Camiones, entregas y rutas en un mapa', link: '/personaliza', query: { activo: 'flotas' }, icon: 'local_shipping', marca: 'startiot' },
      { label: 'Personal en ruta', descripcion: 'Vendedores TAT, impulsadoras y mercaderistas', link: '/personaliza', query: { activo: 'personas' }, icon: 'person_pin_circle', marca: 'startiot' },
      { label: 'Software e IA', descripcion: 'Automatizamos tu operación: CRM, cotizaciones, WhatsApp', link: '/servicios', icon: 'smart_toy', marca: 'start-ai' },
      { label: 'Cotiza software en línea', descripcion: 'Arma tu propuesta y recíbela al instante', link: '/billing', icon: 'request_quote', marca: 'start-ai' },
    ],
  },
  {
    id: 'mas',
    label: 'Más de Start',
    marca: 'agentwallet',
    opciones: [
      { label: 'Edifica', descripcion: 'Tus finanzas en orden · descuento por venir de Start IoT', link: '/soluciones/edifica', icon: 'account_balance_wallet', marca: 'agentwallet' },
      { label: 'DriveFlow', descripcion: 'Motos conectadas · en desarrollo, lista de espera', link: '/soluciones/driveflow', icon: 'two_wheeler', marca: 'driveflow' },
      { label: 'Nosotros', descripcion: 'Quiénes somos', link: '/nosotros', icon: 'groups', marca: 'startiot' },
    ],
  },
];

export const ECOSISTEMA: { id: BrandId; label: string; link: string; descripcion: string }[] = [
  { id: 'startiot', label: 'Crea tu escudo de seguridad', link: '/personaliza', descripcion: 'Vehículos, casa, finca o empresa' },
  { id: 'tienda', label: 'Tienda de equipos', link: '/tienda', descripcion: 'GPS, cámaras, control de acceso' },
  { id: 'start-ai', label: 'Automatiza tu negocio con IA', link: '/servicios', descripcion: 'Agentes, procesos e integraciones' },
  { id: 'agentwallet', label: 'Controla tus finanzas', link: '/soluciones/edifica', descripcion: 'Personales y de tu empresa' },
  { id: 'driveflow', label: 'Flotas de motos conectadas', link: '/soluciones/driveflow', descripcion: 'Telemetría y seguridad · beta' },
];
