import { Component, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductDetailsModalComponent } from '../../shared/components/modals/product-details-modal/product-details-modal';
import { ProposalService } from '../../core/services/proposal.service';

export interface Product {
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
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, ProductDetailsModalComponent],
  templateUrl: './products.html',
  styleUrl: './products.scss',
  encapsulation: ViewEncapsulation.None
})
export class Products {
  products: Product[] = [
    {
      id: 1,
      name: 'NEXUS',
      category: 'sistemas-integrales',
      price: 1500000,
      setupFee: 1500000,
      monthlyFee: 300000,
      rating: 4.9,
      description: 'Sistema integral de IA y automatización: CRM inteligente centralizado, Agentes de IA para WhatsApp, Asignación inteligente de leads.',
      image: 'https://via.placeholder.com/200x200?text=NEXUS',
      badge: 'Sistema Integral',
      isSubscription: true
    },
    {
      id: 2,
      name: 'Nucleus',
      category: 'gestion-operacion',
      price: 900000,
      rating: 4.7,
      description: 'Gestión integral de proyectos. Planificación, seguimiento y control de recursos en un solo lugar.',
      image: 'https://via.placeholder.com/200x200?text=Nucleus',
      badge: 'Gestión'
    },
    {
      id: 3,
      name: 'Forge',
      category: 'gestion-operacion',
      price: 800000,
      rating: 4.6,
      description: 'Catálogo de recursos para estandarizar y gestionar los ítems de tu operación.',
      image: 'https://via.placeholder.com/200x200?text=Forge',
      badge: 'Catálogo'
    },
    {
      id: 4,
      name: 'Blueprint',
      category: 'finanzas-cotizacion',
      price: 1100000,
      rating: 4.8,
      description: 'Constructor de ítems para armar cotizaciones y propuestas de valor de forma estructurada.',
      image: 'https://via.placeholder.com/200x200?text=Blueprint',
      badge: 'Constructor'
    },
    {
      id: 5,
      name: 'Ledger',
      category: 'finanzas-cotizacion',
      price: 1200000,
      rating: 4.8,
      description: 'Motor financiero para gestión de cotizaciones, costos y flujos de caja.',
      image: 'https://via.placeholder.com/200x200?text=Ledger',
      badge: 'Finanzas'
    },
    {
      id: 6,
      name: 'Prism',
      category: 'finanzas-cotizacion',
      price: 500000,
      rating: 4.5,
      description: 'Vista comercial unificada para análisis y toma de decisiones.',
      image: 'https://via.placeholder.com/200x200?text=Prism',
      badge: 'Comercial'
    },
    {
      id: 7,
      name: 'Stamp',
      category: 'automatizacion-ia',
      price: 1100000,
      rating: 4.6,
      description: 'Generador de documentos automatizado para propuestas y contratos.',
      image: 'https://via.placeholder.com/200x200?text=Stamp',
      badge: 'Documentos'
    },
    {
      id: 8,
      name: 'Config',
      category: 'gestion-operacion',
      price: 400000,
      rating: 4.4,
      description: 'Panel de administración para configurar usuarios, permisos y parámetros del sistema.',
      image: 'https://via.placeholder.com/200x200?text=Config',
      badge: 'Admin'
    },
    {
      id: 9,
      name: 'Forex',
      category: 'finanzas-cotizacion',
      price: 500000,
      rating: 4.5,
      description: 'Módulo multi-moneda para operaciones internacionales y conversión de divisas.',
      image: 'https://via.placeholder.com/200x200?text=Forex',
      badge: 'Multi-moneda'
    },
    {
      id: 10,
      name: 'Sentinel',
      category: 'automatizacion-ia',
      price: 600000,
      rating: 4.6,
      description: 'Alertas de desviación para monitorear presupuestos y detectar anomalías.',
      image: 'https://via.placeholder.com/200x200?text=Sentinel',
      badge: 'Alertas'
    },
    {
      id: 11,
      name: 'Approval',
      category: 'automatizacion-ia',
      price: 500000,
      rating: 4.5,
      description: 'Journey de aprobación para flujos de autorización configurables.',
      image: 'https://via.placeholder.com/200x200?text=Approval',
      badge: 'Aprobaciones'
    },
    {
      id: 12,
      name: 'Bridge',
      category: 'automatizacion-ia',
      price: 400000,
      rating: 4.4,
      description: 'Integración con CRMs externos para sincronizar datos y oportunidades.',
      image: 'https://via.placeholder.com/200x200?text=Bridge',
      badge: 'Integración'
    }
  ];

  filteredProducts: Product[] = [...this.products];

  selectedProduct: Product | null = null;
  showDetailsModal = false;

  categoryFilter = 'all';
  priceFilter = 'all';
  ratingFilter = 'all';
  minPrice: number | null = null;
  maxPrice: number | null = null;

  constructor(private proposalService: ProposalService) {}

  filterProducts() {
    this.filteredProducts = this.products.filter(p => {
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
    });
  }

  addToProposal(product: Product) {
    this.proposalService.addItem({
      name: product.name,
      price: product.price,
      image: product.image,
      category: this.getCategoryName(product.category)
    });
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

  formatPrice(value: number | undefined | null): string {
    return (value ?? 0).toLocaleString('es-CO');
  }

  getProductIcon(category: string) {
    const icons: Record<string, string> = {
      'sistemas-integrales': 'robot',
      'gestion-operacion': 'project-diagram',
      'finanzas-cotizacion': 'file-invoice-dollar',
      'automatizacion-ia': 'microchip'
    };
    return icons[category] || 'cogs';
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
