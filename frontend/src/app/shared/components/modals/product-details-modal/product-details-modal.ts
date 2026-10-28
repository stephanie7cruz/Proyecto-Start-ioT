import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ProductDetails {
  id: number;
  idCatalogo?: string;
  name: string;
  category: string;
  price: number;
  setupFee?: number;
  monthlyFee?: number;
  rating: number;
  description: string;
  longDescription?: string;
  image: string;
  badge?: string;
  isSubscription?: boolean;
  benefits?: string[];
  flowSteps?: { title: string; desc: string }[];
  deliverables?: string[];
  metrics?: { label: string; value: string }[];
  enPromocion?: boolean;
  precioOriginal?: number;
  descuentoPct?: number;
}

@Component({
  selector: 'app-product-details-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product-details-modal.html',
  styleUrls: ['./product-details-modal.scss']
})
export class ProductDetailsModalComponent {
  @Input() product: ProductDetails | null = null;
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() addToCart = new EventEmitter<ProductDetails>();

  getProductIcon(category: string): string {
    const icons: Record<string, string> = {
      'sistemas-integrales': 'robot',
      'gestion-operacion': 'project-diagram',
      'finanzas-cotizacion': 'file-invoice-dollar',
      'automatizacion-ia': 'microchip'
    };
    return icons[category] || 'cogs';
  }

  getCategoryName(category: string): string {
    const names: Record<string, string> = {
      'sistemas-integrales': 'Sistemas Integrales',
      'gestion-operacion': 'Gestión y Operación',
      'finanzas-cotizacion': 'Finanzas y Cotización',
      'automatizacion-ia': 'Automatización e IA'
    };
    return names[category] || 'Software';
  }

  getDefaultBenefits(product: ProductDetails): string[] {
    if (product.benefits && product.benefits.length > 0) {
      return product.benefits;
    }
    const categoryBenefits: Record<string, string[]> = {
      'sistemas-integrales': [
        'Integración completa con tu operación actual',
        'Soporte especializado durante la implementación',
        'Actualizaciones y mejoras continuas incluidas'
      ],
      'gestion-operacion': [
        'Centraliza y optimiza tus procesos',
        'Reduce tiempos de ejecución',
        'Mejora la visibilidad operativa'
      ],
      'finanzas-cotizacion': [
        'Cotizaciones más rápidas y precisas',
        'Control total de costos y márgenes',
        'Reportes financieros en tiempo real'
      ],
      'automatizacion-ia': [
        'Automatiza tareas repetitivas',
        'Reduce errores humanos',
        'Escalabilidad sin límites'
      ]
    };
    return categoryBenefits[product.category] || [
      'Integración con el ecosistema Start AI',
      'Implementación guiada',
      'Soporte técnico incluido'
    ];
  }

  getFlowSteps(product: ProductDetails): { title: string; desc: string }[] {
    if (product.flowSteps && product.flowSteps.length > 0) {
      return product.flowSteps;
    }
    return [
      { title: 'Diagnóstico', desc: 'Analizamos tu operación actual.' },
      { title: 'Configuración', desc: 'Adaptamos el módulo a tu proceso.' },
      { title: 'Despliegue', desc: 'Implementamos y capacitamos a tu equipo.' },
      { title: 'Optimización', desc: 'Acompañamiento continuo y mejoras.' }
    ];
  }

  getDeliverables(product: ProductDetails): string[] {
    if (product.deliverables && product.deliverables.length > 0) {
      return product.deliverables;
    }
    return [
      'Configuración e implementación del módulo',
      'Capacitación de equipo',
      'Documentación de operación',
      'Soporte post-implementación'
    ];
  }

  getMetrics(product: ProductDetails): { label: string; value: string }[] {
    if (product.metrics && product.metrics.length > 0) {
      return product.metrics;
    }
    return [
      { label: 'ROI esperado', value: '+30%' },
      { label: 'Tiempo implementación', value: '2-4 semanas' },
      { label: 'Soporte', value: 'Incluido' }
    ];
  }

  onClose() {
    this.close.emit();
  }

  onAddToCart() {
    if (this.product) {
      this.addToCart.emit(this.product);
      this.onClose();
    }
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('product-details-modal')) {
      this.onClose();
    }
  }
}
