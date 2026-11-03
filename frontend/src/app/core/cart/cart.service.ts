import { Injectable, computed, signal } from '@angular/core';

export interface CartItem {
  slug: string;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
}

/**
 * Carrito de la tienda (separado de la propuesta de Start AI).
 * ponytail: solo memoria por ahora; la persistencia en localStorage y el envío al backend llegan con la fase de tienda.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly items = signal<CartItem[]>([]);

  readonly list = this.items.asReadonly();
  readonly count = computed(() => this.items().reduce((n, i) => n + i.cantidad, 0));
  readonly total = computed(() => this.items().reduce((t, i) => t + i.precio * i.cantidad, 0));

  add(item: Omit<CartItem, 'cantidad'>, cantidad = 1): void {
    this.items.update((list) => {
      const found = list.find((i) => i.slug === item.slug);
      return found
        ? list.map((i) => (i.slug === item.slug ? { ...i, cantidad: i.cantidad + cantidad } : i))
        : [...list, { ...item, cantidad }];
    });
  }

  remove(slug: string): void {
    this.items.update((list) => list.filter((i) => i.slug !== slug));
  }
}
