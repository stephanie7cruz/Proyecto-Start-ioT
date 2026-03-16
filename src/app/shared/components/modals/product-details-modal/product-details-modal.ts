import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ProductDetails {
  id: number;
  name: string;
  category: string;
  price: number;
  setupFee?: number;
  monthlyFee?: number;
  rating: number;
  description: string;
  image: string;
  badge?: string;
  isSubscription?: boolean;
  benefits?: string[];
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
