import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const CLAVE = 'sai-propuesta-v1';

export interface LineaCotizacion { idCatalogo: string; nombre: string; cantidad: number; implementacion: number; mensualidad: number }
export interface Cotizacion { implementacion: number; iva: number; total: number; mensualidad: number; lineas: LineaCotizacion[] }
const VACIA: Cotizacion = { implementacion: 0, iva: 0, total: 0, mensualidad: 0, lineas: [] };

export interface ProposalItem {
  name: string;
  price: number;
  image: string;
  quantity: number;
  category?: string;
  idCatalogo?: string;
}

// Mapea el nombre visible de la categoría (ej. "Sistemas Integrales") a un
// ícono representativo. Se usa en el mini-carrito, el modal del carrito y el
// resumen de checkout para mostrar una insignia consistente en vez de la
// imagen del producto (los productos son módulos de software, no tienen foto).
const CATEGORY_ICONS: Record<string, string> = {
  'Sistemas Integrales': 'robot',
  'Gestión y Operación': 'project-diagram',
  'Finanzas y Cotización': 'file-invoice-dollar',
  'Automatización e IA': 'microchip'
};

export function getCategoryIcon(category?: string): string {
  return (category && CATEGORY_ICONS[category]) || 'cube';
}

@Injectable({ providedIn: 'root' })
export class ProposalService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  /** La propuesta (carrito de automatizaciones) se guarda en el navegador: no se pierde al recargar. */
  private items = signal<ProposalItem[]>(this.leer());

  private readonly http = inject(HttpClient);

  constructor() {
    effect((onCleanup) => {
      const l = this.items();
      if (!this.browser) return;
      try {
        localStorage.setItem(CLAVE, JSON.stringify(l));
      } catch {}
      if (!l.length) {
        this.cotizacion.set(VACIA);
        return;
      }
      const items = l.filter((i) => i.idCatalogo).map((i) => ({ idCatalogo: i.idCatalogo, cantidad: i.quantity }));
      const sub = this.http.post<Cotizacion>(`${environment.apiUrl}/api/catalogo/cotizar`, { items }).subscribe({
        next: (c) => this.cotizacion.set(c),
        error: () => this.cotizacion.set(VACIA),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  private leer(): ProposalItem[] {
    if (!this.browser) return [];
    try {
      const l = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      return Array.isArray(l) ? l.filter((i) => i && typeof i.name === 'string' && i.quantity > 0) : [];
    } catch {
      return [];
    }
  }

  readonly proposalItems = this.items.asReadonly();
  readonly itemCount = computed(() => this.items().length);
  /** Cotización calculada por el backend con los precios de la base de datos (POST /api/catalogo/cotizar). */
  private readonly cotizacion = signal<Cotizacion>(VACIA);
  /** Implementación de los módulos (antes de IVA). */
  readonly subtotal = computed(() => this.cotizacion().implementacion);
  /** Ya no hay tarifa aparte: la implementación de cada módulo viene en el subtotal. */
  readonly hasSetupFee = computed(() => false);
  readonly setupFee = computed(() => 0);
  readonly taxes = computed(() => this.cotizacion().iva);
  readonly total = computed(() => this.cotizacion().total);
  readonly mensualidad = computed(() => this.cotizacion().mensualidad);
  /** Línea del servidor para un módulo (nombre y precio vigentes en la base de datos). */
  linea(idCatalogo?: string): LineaCotizacion | undefined {
    return this.cotizacion().lineas.find((l) => l.idCatalogo === idCatalogo);
  }

  addItem(item: Omit<ProposalItem, 'quantity'>): void {
    const current = this.items();
    const existing = current.find(i => i.name === item.name);
    if (existing) {
      this.updateQuantity(existing, existing.quantity + 1);
    } else {
      this.items.set([...current, { ...item, quantity: 1 }]);
    }
  }

  updateQuantity(item: ProposalItem, quantity: number): void {
    if (quantity < 1) {
      this.removeByName(item.name);
      return;
    }
    this.items.update(list =>
      list.map(i => (i.name === item.name ? { ...i, quantity } : i))
    );
  }

  removeItem(item: ProposalItem): void {
    this.removeByName(item.name);
  }

  removeByName(name: string): void {
    this.items.update(list => list.filter(i => i.name !== name));
  }

  increment(item: ProposalItem): void {
    this.updateQuantity(item, item.quantity + 1);
  }

  decrement(item: ProposalItem): void {
    if (item.quantity > 1) {
      this.updateQuantity(item, item.quantity - 1);
    }
  }

  clear(): void {
    this.items.set([]);
  }
}
