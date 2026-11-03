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
  volver?: NavItem;
  estado: { label: string; tone: Tone; pulse?: boolean };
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
  { label: 'Tienda IoT', link: '/tienda' },
  { label: 'Start AI · Automatización', link: '/servicios' },
  { label: 'AgentWallet · Finanzas', link: '/soluciones/agentwallet' },
  { label: 'DriveFlow · Flotas', link: '/soluciones/driveflow' },
  { label: 'Todas las soluciones', link: '/soluciones' },
];

const SOPORTE_LINKS: NavItem[] = [
  { label: 'Contacto y soporte', link: '/contacto' },
  { label: 'Seguimiento de pedido', link: '/pedido' },
  { label: 'Mi cuenta', link: '/cuenta' },
  { label: 'Términos y condiciones', link: '/legal/terminos' },
  { label: 'Privacidad y datos', link: '/legal/privacidad' },
];

const PORTAL_NAV: NavItem[] = [
  { label: 'Inicio', link: '/', exact: true },
  { label: 'Tienda', link: '/tienda' },
  { label: 'Servicios', link: '/servicios' },
  { label: 'Soluciones', link: '/soluciones' },
  { label: 'Nosotros', link: '/nosotros' },
  { label: 'Contacto', link: '/contacto' },
];

const STARTIOT: BrandConfig = {
  id: 'startiot',
  nombre: 'Start IoT',
  wordmark: ['START', 'IOT'],
  icono: 'hub',
  tagline: 'Precision Telemetry',
  inicio: '/',
  tipo: 'portal',
  estado: { label: 'Envíos a toda Colombia', tone: 'highlight', pulse: true },
  nav: PORTAL_NAV,
  cta: { label: 'Armar mi kit', link: '/personaliza', icon: 'tune' },
  bolsa: { label: 'Carrito de compras', link: '/carrito', icon: 'shopping_bag', fuente: 'carrito' },
  buscador: 'Buscar GPS, cámara, sensor o SKU…',
  footer: {
    descripcion:
      'Rastreo GPS, control de acceso, sensores y automatización para tus vehículos, tu casa y tu empresa. Equipos homologados, instalación guiada y soporte en Colombia.',
    pills: [
      { label: 'Soporte técnico activo', tone: 'highlight', dot: true },
      { label: 'Pagos seguros', icon: 'lock', tone: 'neutral' },
    ],
    columnas: [
      {
        titulo: 'Equipos',
        links: [
          { label: 'Rastreo GPS', link: '/tienda/gps' },
          { label: 'Cámaras y dashcams', link: '/tienda/camaras' },
          { label: 'Control de acceso', link: '/tienda/control-de-acceso' },
          { label: 'Sensores', link: '/tienda/sensores' },
          { label: 'Arma tu kit', link: '/personaliza' },
        ],
      },
      { titulo: 'Ecosistema digital', links: ECOSISTEMA_LINKS },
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
    volver: { label: 'Volver al ecosistema Start IoT', link: '/' },
    estado: { label: 'Agentes en línea', tone: 'success', pulse: true },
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
    nombre: 'AgentWallet',
    wordmark: ['Agent', 'Wallet'],
    icono: 'account_balance_wallet',
    tagline: 'Fintech & Ledgers',
    inicio: '/soluciones/agentwallet',
    tipo: 'subsite',
    volver: { label: 'Volver al ecosistema Start IoT', link: '/' },
    estado: { label: 'Disponible · Web App', tone: 'success', pulse: true },
    nav: [
      { label: 'Características', link: '/soluciones/agentwallet', fragment: 'caracteristicas' },
      { label: 'Cómo funciona', link: '/soluciones/agentwallet', fragment: 'como-funciona' },
      { label: 'Seguridad', link: '/soluciones/agentwallet', fragment: 'seguridad' },
      { label: 'Planes', link: '/soluciones/agentwallet', fragment: 'planes' },
    ],
    cta: { label: 'Probar gratis', link: '/soluciones/agentwallet', fragment: 'empezar', icon: 'arrow_forward' },
    footer: {
      descripcion:
        'Tus finanzas personales y de negocio en orden: presupuesto, obligaciones y flujo de caja con asistencia de IA.',
      pills: [{ label: 'Disponible', tone: 'success', dot: true }],
      columnas: [
        {
          titulo: 'Producto',
          links: [
            { label: 'Características', link: '/soluciones/agentwallet', fragment: 'caracteristicas' },
            { label: 'Cómo funciona', link: '/soluciones/agentwallet', fragment: 'como-funciona' },
            { label: 'Planes', link: '/soluciones/agentwallet', fragment: 'planes' },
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
    volver: { label: 'Volver a soluciones digitales', link: '/soluciones' },
    estado: { label: 'Beta privada', tone: 'warning', pulse: true },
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
export const ECOSISTEMA: { id: BrandId; label: string; link: string }[] = [
  { id: 'startiot', label: 'Start IoT', link: '/' },
  { id: 'tienda', label: 'Tienda', link: '/tienda' },
  { id: 'start-ai', label: 'Start AI', link: '/servicios' },
  { id: 'agentwallet', label: 'AgentWallet', link: '/soluciones/agentwallet' },
  { id: 'driveflow', label: 'DriveFlow', link: '/soluciones/driveflow' },
];
