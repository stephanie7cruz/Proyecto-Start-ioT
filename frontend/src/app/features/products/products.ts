import { Component, OnInit, ViewEncapsulation, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CopPipe, UiBadge, UiButton, UiEmptyState, UiField, UiIcon, UiInput, UiSkeleton } from '../../shared/ui';
import { FormsModule } from '@angular/forms';
import { ProductDetailsModalComponent } from '../../shared/components/modals/product-details-modal/product-details-modal';
import { ProposalService } from '../../core/services/proposal.service';
import { Product, ProductCombo, ProductsService } from '../../core/services/products.service';

export type { Product };

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProductDetailsModalComponent, CopPipe, UiBadge, UiButton, UiEmptyState, UiField, UiIcon, UiInput, UiSkeleton],
  templateUrl: './products.html',
  styleUrl: './products.scss',
  encapsulation: ViewEncapsulation.None
})
export class Products implements OnInit {
  // Respaldo local — se usa solo si el catálogo del CRM no responde o
  // está vacío, para que la landing nunca se quede sin productos.
  private readonly FALLBACK_PRODUCTS: Product[] = [
    {
      id: 1,
      name: 'NEXUS',
      category: 'sistemas-integrales',
      price: 1500000,
      setupFee: 1500000,
      monthlyFee: 300000,
      rating: 4.9,
      description: 'Sistema integral de IA y automatización que orquesta CRM, agentes inteligentes y asignación de leads en una sola plataforma.',
      longDescription: 'NEXUS es el núcleo operativo de Start AI. Integra un CRM inteligente, agentes de IA para WhatsApp y un motor de asignación predictiva de leads. No es solo software: es una arquitectura viva que aprende de tu operación y escala contigo.',
      image: 'https://via.placeholder.com/200x200?text=NEXUS',
      badge: 'Sistema Integral',
      isSubscription: true,
      benefits: [
        'CRM centralizado con insights predictivos y scoring automático de leads',
        'Agentes de IA para WhatsApp que califican y atienden 24/7',
        'Asignación inteligente por disponibilidad, historial y probabilidad de cierre',
        'Panel unificado con métricas en tiempo real y trazabilidad completa'
      ],
      flowSteps: [
        { title: 'Captura', desc: 'El lead ingresa por landing, WhatsApp o formulario.' },
        { title: 'Calificación IA', desc: 'NEXUS asigna un score automático basado en perfil y comportamiento.' },
        { title: 'Asignación', desc: 'El lead se distribuye al comercial óptimo según reglas de negocio.' },
        { title: 'Seguimiento', desc: 'El CRM registra interacciones, tareas y avances.' },
        { title: 'Cierre', desc: 'Se genera la cotización y se migra a implementación.' }
      ],
      deliverables: [
        'Instalación y configuración del ecosistema NEXUS',
        'Capacitación de equipo comercial y administrativo',
        'Agentes de IA entrenados con tu catálogo y tono de marca',
        'Documentación de operación y mantenimiento'
      ],
      metrics: [
        { label: 'Tiempo respuesta', value: '< 30s' },
        { label: 'Cobertura', value: '24/7' },
        { label: 'Mejora en cierre', value: '+40%' }
      ]
    },
    {
      id: 2,
      name: 'Nucleus',
      category: 'gestion-operacion',
      price: 900000,
      rating: 4.7,
      description: 'Gestión integral de proyectos. Planificación, seguimiento y control de recursos en un solo lugar.',
      longDescription: 'Nucleus centraliza la gestión de proyectos y recursos. Combina planificación ágil, control de presupuestos en tiempo real y un panel de colaboración para que cada miembro del equipo vea exactamente qué hacer y cuándo.',
      image: 'https://via.placeholder.com/200x200?text=Nucleus',
      badge: 'Gestión',
      benefits: [
        'Planificación de proyectos con dependencias y hitos visuales',
        'Control presupuestario por fase y línea de trabajo',
        'Panel de equipo: carga, disponibilidad y productividad',
        'Alertas de desviación y retraso automáticas'
      ],
      flowSteps: [
        { title: 'Planificación', desc: 'Definición de alcance, hitos y recursos asignados.' },
        { title: 'Ejecución', desc: 'El equipo registra avances y consume recursos.' },
        { title: 'Control', desc: 'Nucleus compara avance vs plan y alerta desviaciones.' },
        { title: 'Cierre', desc: 'Se exportan métricas de desempeño y lecciones aprendidas.' }
      ],
      deliverables: [
        'Configuración de proyectos piloto con tu operación real',
        'Plantillas de proyecto y checklists operativos',
        'Capacitación en metodología y uso de Nucleus',
        'Informe inicial de salud de proyectos'
      ],
      metrics: [
        { label: 'Visibilidad', value: '100%' },
        { label: 'Reducción retrasos', value: '-35%' },
        { label: 'Adopción equipo', value: '> 90%' }
      ]
    },
    {
      id: 3,
      name: 'Forge',
      category: 'gestion-operacion',
      price: 800000,
      rating: 4.6,
      description: 'Catálogo de recursos para estandarizar y gestionar los ítems de tu operación.',
      longDescription: 'Forge es el repositorio central de activos digitales y recursos operativos. Normaliza servicios, productos, materiales y reglas de negocio en un catálogo consultable que elimina la improvisación y reduce errores.',
      image: 'https://via.placeholder.com/200x200?text=Forge',
      badge: 'Catálogo',
      benefits: [
        'Catálogo unificado de servicios, productos y recursos',
        'Versionado y aprobación de ítems antes de publicar',
        'Búsqueda avanzada con filtros por categoría, estado y responsable',
        'Integración con cotización y facturación'
      ],
      flowSteps: [
        { title: 'Creación', desc: 'El equipo define el ítem con especificaciones y precio.' },
        { title: 'Validación', desc: 'Un líder aprueba el ítem antes de publicarlo.' },
        { title: 'Publicación', desc: 'El ítem queda disponible en el catálogo oficial.' },
        { title: 'Consumo', desc: 'Se usa en cotizaciones, proyectos y reportes.' }
      ],
      deliverables: [
        'Migración y limpieza de catálogo actual',
        'Configuración de categorías, atributos y flujos de aprobación',
        'Capacitación a administradores del catálogo',
        'Primer ciclo de ítems publicados y validados'
      ],
      metrics: [
        { label: 'Errores de ítem', value: '-60%' },
        { label: 'Tiempo de búsqueda', value: '-80%' },
        { label: 'Items normalizados', value: '100%' }
      ]
    },
    {
      id: 4,
      name: 'Blueprint',
      category: 'finanzas-cotizacion',
      price: 1100000,
      rating: 4.8,
      description: 'Constructor de ítems para armar cotizaciones y propuestas de valor de forma estructurada.',
      longDescription: 'Blueprint transforma la creación de propuestas en un proceso repetible y predecible. Ensambla ofertas a partir de ítems validados, aplica reglas de descuento y genera documentos profesionales listos para enviar.',
      image: 'https://via.placeholder.com/200x200?text=Blueprint',
      badge: 'Constructor',
      benefits: [
        'Constructor visual de propuestas por bloques',
        'Reglas de descuento y margen configurables',
        'Plantillas de propuesta alineadas con la marca',
        'Exportación a PDF y vinculación con cotización'
      ],
      flowSteps: [
        { title: 'Selección', desc: 'El comercial elige ítems del catálogo.' },
        { title: 'Ensamblaje', desc: 'Blueprint organiza los ítems en secciones de la propuesta.' },
        { title: 'Validación', desc: 'Se aplican reglas de precio, descuento y margen.' },
        { title: 'Generación', desc: 'Se exporta el documento final en PDF.' }
      ],
      deliverables: [
        'Configuración de plantillas de propuesta',
        'Reglas de precio, descuento y margen por cliente/tipo',
        'Integración con catálogo Forge',
        'Capacitación en armado y edición de propuestas'
      ],
      metrics: [
        { label: 'Tiempo de armado', value: '-70%' },
        { label: 'Errores de precio', value: '0%' },
        { label: 'Aprobaciones', value: '> 95%' }
      ]
    },
    {
      id: 5,
      name: 'Ledger',
      category: 'finanzas-cotizacion',
      price: 1200000,
      rating: 4.8,
      description: 'Motor financiero para gestión de cotizaciones, costos y flujos de caja.',
      longDescription: 'Ledger es el motor financiero que conecta cotizaciones, costos y cobranza. Traza cada peso desde la propuesta hasta el cobro, con reportes automáticos y control de márgenes por proyecto.',
      image: 'https://via.placeholder.com/200x200?text=Ledger',
      badge: 'Finanzas',
      benefits: [
        'Trazabilidad completa: cotización -> costo -> factura -> pago',
        'Control de márgenes por proyecto y por cliente',
        'Reportes financieros automáticos y actualizados',
        'Alertas de vencimiento y cartera vencida'
      ],
      flowSteps: [
        { title: 'Cotización', desc: 'Blueprint genera la propuesta y Ledger reserva el precio.' },
        { title: 'Costeo', desc: 'Se registran costos reales y se comparan contra estimados.' },
        { title: 'Facturación', desc: 'Se genera la factura ligada al proyecto y cliente.' },
        { title: 'Seguimiento', desc: 'Ledger muestra cobranza, cartera y márgenes.' }
      ],
      deliverables: [
        'Configuración de plan de cuentas y centros de costo',
        'Integración con flujo de cotización y facturación',
        'Reportes financieros automáticos (P&L, cartera, márgenes)',
        'Capacitación al equipo financiero y comercial'
      ],
      metrics: [
        { label: 'Precisión margen', value: '> 98%' },
        { label: 'Tiempo reporte', value: '< 5min' },
        { label: 'Cartera vencida', value: '< 2%' }
      ]
    },
    {
      id: 6,
      name: 'Prism',
      category: 'finanzas-cotizacion',
      price: 500000,
      rating: 4.5,
      description: 'Vista comercial unificada para análisis y toma de decisiones.',
      longDescription: 'Prism es el panel de inteligencia comercial que unifica datos de pipeline, proyectos y finanzas. Permite a líderes tomar decisiones con números en tiempo real, no con reportes estáticos.',
      image: 'https://via.placeholder.com/200x200?text=Prism',
      badge: 'Comercial',
      benefits: [
        'Dashboard unificado: pipeline, proyectos, ingresos y costos',
        'Filtros por comercial, cliente, etapa y período',
        'Proyecciones de ingresos y escenarios what-if',
        'Exportación de datos para análisis externo'
      ],
      flowSteps: [
        { title: 'Recolección', desc: 'Prism consume datos de NEXUS, Ledger y Nucleus.' },
        { title: 'Procesamiento', desc: 'Agrega métricas, calcula tasas y normaliza períodos.' },
        { title: 'Visualización', desc: 'Dashboards interactivos por rol y permiso.' },
        { title: 'Decisión', desc: 'El líder explora escenarios y define acciones.' }
      ],
      deliverables: [
        'Dashboards por rol: director, comercial y administrativo',
        'Configuración de indicadores y metas',
        'Capacitación en lectura y uso de Prism',
        'Primer ciclo de reporting automático'
      ],
      metrics: [
        { label: 'Decisiones/día', value: '+300%' },
        { label: 'Reporting manual', value: '0' },
        { label: 'Actualización datos', value: 'Tiempo real' }
      ]
    },
    {
      id: 7,
      name: 'Stamp',
      category: 'automatizacion-ia',
      price: 1100000,
      rating: 4.6,
      description: 'Generador de documentos automatizado para propuestas y contratos.',
      longDescription: 'Stamp elimina el copy-paste y las versiones obsoletas. Ensambla documentos legales y comerciales a partir de plantillas vivas, inserta datos del CRM y genera PDFs listos para firma en segundos.',
      image: 'https://via.placeholder.com/200x200?text=Stamp',
      badge: 'Documentos',
      benefits: [
        'Plantillas dinámicas vinculadas a datos del CRM',
        'Generación de PDFs en segundos sin errores de copiado',
        'Flujo de aprobación antes de enviar al cliente',
        'Historial de versiones y trazabilidad por documento'
      ],
      flowSteps: [
        { title: 'Plantilla', desc: 'Stamp carga la plantilla con placeholders definidos.' },
        { title: 'Inyección', desc: 'Toma datos del negocio, cuenta y cotización.' },
        { title: 'Revisión', desc: 'El usuario valida y aprueba el documento.' },
        { title: 'Entrega', desc: 'Se genera el PDF y se registra en el historial.' }
      ],
      deliverables: [
        'Migración de plantillas actuales a Stamp',
        'Configuración de placeholders y reglas de negocio',
        'Integración con flujo de cotización y contratos',
        'Capacitación en edición y generación de documentos'
      ],
      metrics: [
        { label: 'Tiempo por documento', value: '< 2min' },
        { label: 'Errores de versión', value: '0' },
        { label: 'Documentos/día', value: '10x' }
      ]
    },
    {
      id: 8,
      name: 'Config',
      category: 'gestion-operacion',
      price: 400000,
      rating: 4.4,
      description: 'Panel de administración para configurar usuarios, permisos y parámetros del sistema.',
      longDescription: 'Config es el panel de control operativo. Gestiona usuarios, roles, parámetros empresariales y preferencias del sistema desde un solo lugar, con control de cambios y auditoría.',
      image: 'https://via.placeholder.com/200x200?text=Config',
      badge: 'Admin',
      benefits: [
        'Gestión de usuarios, roles y permisos granulares',
        'Parámetros empresariales centralizados (nómina, bancos, métricas)',
        'Auditoría de cambios por administrador',
        'Configuración de etapas y campos del pipeline'
      ],
      flowSteps: [
        { title: 'Acceso', desc: 'El administrador ingresa con credenciales válidas.' },
        { title: 'Configuración', desc: 'Edita parámetros, roles o etapas del pipeline.' },
        { title: 'Validación', desc: 'Config aplica reglas y valida consistencia.' },
        { title: 'Propagación', desc: 'Los cambios se reflejan en todo el ecosistema.' }
      ],
      deliverables: [
        'Configuración inicial de roles y permisos',
        'Carga de parámetros empresariales',
        'Capacitación a administradores del sistema',
        'Primer ciclo de auditoría configurado'
      ],
      metrics: [
        { label: 'Tiempo onboarding', value: '-80%' },
        { label: 'Errores de config', value: '0%' },
        { label: 'Cambios auditados', value: '100%' }
      ]
    },
    {
      id: 9,
      name: 'Forex',
      category: 'finanzas-cotizacion',
      price: 500000,
      rating: 4.5,
      description: 'Módulo multi-moneda para operaciones internacionales y conversión de divisas.',
      longDescription: 'Forex permite operar en múltiples monedas con conversiones automáticas basadas en TRM. Cotiza, factura y reporta en la moneda del cliente, manteniendo el control en tu moneda base.',
      image: 'https://via.placeholder.com/200x200?text=Forex',
      badge: 'Multi-moneda',
      benefits: [
        'Cotizaciones y facturas en la moneda del cliente',
        'Conversión automática con TRM configurable',
        'Control de ganancias cambiarias por operación',
        'Reportes en moneda base y local'
      ],
      flowSteps: [
        { title: 'Configuración', desc: 'Se definen monedas y la TRM de referencia.' },
        { title: 'Cotización', desc: 'Se genera la propuesta en USD, EUR o COP.' },
        { title: 'Conversión', desc: 'Forex aplica la tasa vigente al cobro o pago.' },
        { title: 'Reporte', desc: 'Se consolida en moneda base para finanzas.' }
      ],
      deliverables: [
        'Configuración de monedas y tasas de cambio',
        'Integración con cotización y facturación',
        'Reportes multi-moneda para finanzas',
        'Capacitación en operación internacional'
      ],
      metrics: [
        { label: 'Monedas soportadas', value: '5+' },
        { label: 'Error cambiario', value: '< 0.1%' },
        { label: 'Tiempo conversión', value: 'Instantáneo' }
      ]
    },
    {
      id: 10,
      name: 'Sentinel',
      category: 'automatizacion-ia',
      price: 600000,
      rating: 4.6,
      description: 'Alertas de desviación para monitorear presupuestos y detectar anomalías.',
      longDescription: 'Sentinel es el sistema de monitoreo inteligente que vigila presupuestos, plazos y consumos. Detecta anomalías antes de que se conviertan en problemas y envía alertas automáticas a los responsables.',
      image: 'https://via.placeholder.com/200x200?text=Sentinel',
      badge: 'Alertas',
      benefits: [
        'Monitoreo continuo de presupuestos, plazos y recursos',
        'Detección de anomalías con reglas configurables',
        'Alertas por correo y WhatsApp a responsables',
        'Historial de alertas y resolución'
      ],
      flowSteps: [
        { title: 'Definición', desc: 'Se configuran umbrales y reglas de alerta.' },
        { title: 'Monitoreo', desc: 'Sentinel evalúa métricas en tiempo real.' },
        { title: 'Detección', desc: 'Identifica desviaciones y anomalías.' },
        { title: 'Notificación', desc: 'Envía alerta al responsable y registra el evento.' }
      ],
      deliverables: [
        'Configuración de reglas y umbrales de alerta',
        'Integración con proyectos y finanzas',
        'Canales de notificación (correo, WhatsApp)',
        'Capacitación en gestión de alertas'
      ],
      metrics: [
        { label: 'Detección temprana', value: '100%' },
        { label: 'Falsos positivos', value: '< 5%' },
        { label: 'Tiempo respuesta', value: '< 1h' }
      ]
    },
    {
      id: 11,
      name: 'Approval',
      category: 'automatizacion-ia',
      price: 500000,
      rating: 4.5,
      description: 'Journey de aprobación para flujos de autorización configurables.',
      longDescription: 'Approval orquesta flujos de autorización complejos: presupuestos, contratos, descuentos y más. Cada solicitud sigue un journey configurable con niveles, tiempos de respuesta y respaldos automáticos.',
      image: 'https://via.placeholder.com/200x200?text=Approval',
      badge: 'Aprobaciones',
      benefits: [
        'Flujos de aprobación configurables por tipo y monto',
        'SLA automático con escalación por tiempo',
        'Respaldo automático y trazabilidad por solicitud',
        'Integración con documentos y notificaciones'
      ],
      flowSteps: [
        { title: 'Solicitud', desc: 'Un usuario crea una solicitud de aprobación.' },
        { title: 'Ruteo', desc: 'Approval determina el flujo según reglas.' },
        { title: 'Revisión', desc: 'El aprobador recibe la solicitud y decide.' },
        { title: 'Cierre', desc: 'Se registra la decisión y se notifica al solicitante.' }
      ],
      deliverables: [
        'Configuración de flujos y reglas de aprobación',
        'Integración con cotizaciones y contratos',
        'Capacitación a equipos administrativos y comerciales',
        'Primer ciclo de aprobaciones operativas'
      ],
      metrics: [
        { label: 'Ciclo de aprobación', value: '-60%' },
        { label: 'SLA cumplido', value: '> 95%' },
        { label: 'Solicitudes sin respuesta', value: '0' }
      ]
    },
    {
      id: 12,
      name: 'Bridge',
      category: 'automatizacion-ia',
      price: 400000,
      rating: 4.4,
      description: 'Integración con CRMs externos para sincronizar datos y oportunidades.',
      longDescription: 'Bridge conecta Start AI con tus herramientas existentes. Sincroniza leads, contactos, oportunidades y facturas entre HubSpot, Salesforce, Pipedrive o tu CRM propio en tiempo real.',
      image: 'https://via.placeholder.com/200x200?text=Bridge',
      badge: 'Integración',
      benefits: [
        'Sincronización bidireccional en tiempo real',
        'Mapeo configurable de campos y objetos',
        'Log de errores y reintentos automáticos',
        'Sin costo por transacción ni límite de registros'
      ],
      flowSteps: [
        { title: 'Conexión', desc: 'Bridge se autentica contra el CRM externo.' },
        { title: 'Mapeo', desc: 'Se definen equivalencias de campos y objetos.' },
        { title: 'Sincronización', desc: 'Los datos fluyen automáticamente en ambos sentidos.' },
        { title: 'Monitoreo', desc: 'Se registra el estado y se alertan fallos.' }
      ],
      deliverables: [
        'Conexión y autenticación con tu CRM externo',
        'Mapeo de campos y objetos según tu esquema',
        'Prueba de concepto con datos reales',
        'Documentación de operación y troubleshooting'
      ],
      metrics: [
        { label: 'Sincronización', value: '< 2min' },
        { label: 'Disponibilidad', value: '99.9%' },
        { label: 'Pérdida de datos', value: '0%' }
      ]
    }
  ];

  // Signals — el proyecto usa provideZonelessChangeDetection() (app.config.ts),
  // así que el estado que cambia dentro de un .subscribe() de HTTP DEBE ser una
  // signal (o disparar detección manual); una propiedad plana asignada async no
  // repinta la vista en modo zoneless (bug real: los datos llegaban bien pero
  // el DOM se quedaba en "0 productos").
  products = signal<Product[]>([]);
  filteredProducts = signal<Product[]>([]);
  combos = signal<ProductCombo[]>([]);
  loadingProducts = signal(true);

  selectedProduct: Product | null = null;
  showDetailsModal = false;

  categoryFilter = 'all';
  priceFilter = 'all';
  ratingFilter = 'all';
  minPrice: number | null = null;
  maxPrice: number | null = null;

  constructor(
    protected proposalService: ProposalService,
    private productsService: ProductsService
  ) {}

  ngOnInit(): void {
    this.productsService.getProductosPublicados().subscribe({
      next: (res) => {
        const validos = (res.data || []).filter(this.esProductoValido);
        this.products.set((res.success && validos.length) ? validos : this.FALLBACK_PRODUCTS);
        this.combos.set(res.combos || []);
        this.loadingProducts.set(false);
        this.filterProducts();
      },
      error: () => {
        this.products.set(this.FALLBACK_PRODUCTS);
        this.loadingProducts.set(false);
        this.filterProducts();
      }
    });
  }

  // Filtro defensivo: si el CRM llegara a devolver un producto sin nombre o
  // sin precio (ej. publicado por error, sin contenido configurado), no debe
  // colar a la landing y degradar la experiencia — mejor no mostrarlo.
  private esProductoValido(p: Product): boolean {
    return !!(p.name && p.name.trim()) && !!(p.price && p.price > 0);
  }

  addComboToProposal(combo: ProductCombo) {
    const items = this.products().filter(p => combo.productoIds.indexOf(p.idCatalogo || String(p.id)) !== -1);
    if (!items.length) return;
    const precioPorItem = Math.round(combo.precioCombo / items.length);
    items.forEach(product => {
      this.proposalService.addItem({
        name: product.name,
        price: precioPorItem,
        image: product.image,
        category: this.getCategoryName(product.category),
        idCatalogo: product.idCatalogo
      });
    });
    this.lastAddedProduct = combo.nombre;
    setTimeout(() => { this.lastAddedProduct = null; }, 2500);
  }

  filterProducts() {
    this.filteredProducts.set(this.products().filter(p => {
      if (this.categoryFilter !== 'all' && p.category !== this.categoryFilter) return false;
      if (this.ratingFilter !== 'all' && p.rating < parseFloat(this.ratingFilter)) return false;
      if (this.priceFilter !== 'all') {
        const parts = this.priceFilter.split('-');
        const min = parseFloat(parts[0].replace(/\D/g, '')) || 0;
        const hasPlus = this.priceFilter.includes('+');
        const max = hasPlus ? Infinity : (parseFloat(parts[1]?.replace(/\D/g, '') || '0') || Infinity);
        if (p.price < min) return false;
        if (!hasPlus && max !== Infinity && p.price > max) return false;
      }
      if (this.minPrice !== null && p.price < this.minPrice) return false;
      if (this.maxPrice !== null && p.price > this.maxPrice) return false;
      return true;
    }));
  }

  addToProposal(product: Product) {
    this.proposalService.addItem({
      name: product.name,
      price: product.price,
      image: product.image,
      category: this.getCategoryName(product.category),
      idCatalogo: product.idCatalogo
    });
    this.lastAddedProduct = product.name;
    setTimeout(() => { this.lastAddedProduct = null; }, 2500);
  }

  viewProductDetails(product: Product) {
    this.selectedProduct = product;
    this.showDetailsModal = true;
  }

  closeDetailsModal() {
    this.selectedProduct = null;
    this.showDetailsModal = false;
  }

  onAddToProposalFromModal(product: Product) {
    this.addToProposal(product);
    this.closeDetailsModal();
  }

  lastAddedProduct: string | null = null;

  formatPrice(value: number | undefined | null): string {
    return (value ?? 0).toLocaleString('es-CO');
  }

  getProductIcon(category: string) {
    // Material Symbols (sistema de íconos del portal).
    const icons: Record<string, string> = {
      'sistemas-integrales': 'smart_toy',
      'gestion-operacion': 'account_tree',
      'finanzas-cotizacion': 'request_quote',
      'automatizacion-ia': 'memory'
    };
    return icons[category] || 'apps';
  }

  getCategoryName(category: string) {
    const names: Record<string, string> = {
      'sistemas-integrales': 'Sistemas Integrales',
      'gestion-operacion': 'Gestión y Operación',
      'finanzas-cotizacion': 'Finanzas y Cotización',
      'automatizacion-ia': 'Automatización e IA'
    };
    return names[category] || 'Software';
  }

  renderStars(rating: number) {
    const full = Math.floor(rating);
    const half = rating % 1 !== 0;
    return {
      full: Array(full),
      half,
      empty: Array(5 - Math.ceil(rating))
    };
  }
}
