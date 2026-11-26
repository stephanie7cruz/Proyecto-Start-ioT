import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TiendaService } from '../services/tienda.service';

export interface CartItem {
  slug: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  /** Texto corto bajo el nombre (p. ej. "Kit para Carro · Bajo el tablero"). */
  detalle?: string;
}

const KEY = 'siot-carrito-v1';

/**
 * Carrito de la tienda (separado de la propuesta de Start AI). En localStorage solo importan slug y cantidad:
 * nombre, precio e imagen se refrescan con el catálogo de la API (base de datos) al cargar, y lo que ya no
 * está publicado sale del carrito. El servidor recalcula el total al crear el pedido.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly items = signal<CartItem[]>(this.leer());

  readonly list = this.items.asReadonly();
  readonly count = computed(() => this.items().reduce((n, i) => n + i.cantidad, 0));
  readonly total = computed(() => this.items().reduce((t, i) => t + i.precio * i.cantidad, 0));

  constructor() {
    if (this.browser) {
      inject(TiendaService).productos$.pipe(takeUntilDestroyed()).subscribe((catalogo) => {
        if (!catalogo.length) return; // la API no respondió: se deja el carrito como está
        const porSlug = new Map(catalogo.map((p) => [p.slug.toLowerCase(), p]));
        this.items.update((list) =>
          list
            .filter((i) => porSlug.has(i.slug))
            .map((i) => {
              const p = porSlug.get(i.slug)!;
              return { ...i, nombre: p.nombre, precio: p.precio, imagen: p.imagen };
            }),
        );
      });
    }
    effect(() => {
      const items = this.items();
      if (!this.browser) return;
      try {
        localStorage.setItem(KEY, JSON.stringify(items));
      } catch {}
    });
  }

  add(item: Omit<CartItem, 'cantidad'>, cantidad = 1): void {
    item = { ...item, slug: item.slug.toLowerCase() }; // el backend resuelve slugs sin distinguir mayúsculas
    this.items.update((list) => {
      const found = list.find((i) => i.slug === item.slug);
      return found
        ? list.map((i) => (i.slug === item.slug ? { ...i, cantidad: i.cantidad + cantidad } : i))
        : [...list, { ...item, cantidad }];
    });
  }

  setCantidad(slug: string, cantidad: number): void {
    if (cantidad < 1) return this.remove(slug);
    this.items.update((list) => list.map((i) => (i.slug === slug ? { ...i, cantidad } : i)));
  }

  remove(slug: string): void {
    this.items.update((list) => list.filter((i) => i.slug !== slug));
  }

  clear(): void {
    this.items.set([]);
  }

  private leer(): CartItem[] {
    if (!this.browser) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(raw) ? raw.filter((i) => i && typeof i.slug === 'string' && i.cantidad > 0) : [];
    } catch {
      return [];
    }
  }
}
