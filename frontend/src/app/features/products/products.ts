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

  /** El catálogo vive en la base de datos (GET /api/catalogo/servicios); si no responde se ofrece reintentar. */
  errorCarga = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.loadingProducts.set(true);
    this.errorCarga.set(false);
    this.productsService.getProductosPublicados().subscribe({
      next: (res) => {
        this.products.set((res.data || []).filter(this.esProductoValido));
        this.combos.set(res.combos || []);
        this.errorCarga.set(!res.success);
        this.loadingProducts.set(false);
        this.filterProducts();
      },
      error: () => {
        this.products.set([]);
        this.errorCarga.set(true);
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
