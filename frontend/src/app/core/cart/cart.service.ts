import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';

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
 * Carrito de la tienda (separado de la propuesta de Start AI). Persiste en localStorage del navegador.
 * ponytail: sin sincronizar con el backend; el pedido se envía completo en el checkout.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly items = signal<CartItem[]>(this.leer());

  readonly list = this.items.asReadonly();
  readonly count = computed(() => this.items().reduce((n, i) => n + i.cantidad, 0));
  readonly total = computed(() => this.items().reduce((t, i) => t + i.precio * i.cantidad, 0));

  constructor() {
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
