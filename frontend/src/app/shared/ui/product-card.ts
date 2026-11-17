import { NgOptimizedImage } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiButton, UiIconButton } from './button';
import { UiIcon } from './icon';
import { CopPipe } from './misc';
import { UiBadge, UiStatusDot } from './status';
import { Tone } from './tones';

/** Datos que pinta la tarjeta. Las páginas mapean su modelo a esta forma. */
export interface UiProduct {
  slug: string;
  nombre: string;
  imagen: string;
  categoria: string;
  precio: number;
  /** "Precio mayorista / directo", "Unidad certificada"… */
  precioLabel?: string;
  compatibilidad?: string;
  compatibilidadIcon?: string;
  spec?: string;
  specIcon?: string;
  /** Etiqueta sobre la imagen, abajo a la derecha (4G LTE, Biométrica…). */
  etiqueta?: string;
  etiquetaIcon?: string;
  /** Badge superior izquierdo (Top ventas, Nuevo). */
  badge?: string;
  badgeTone?: Tone;
  stock?: { label: string; disponible: boolean };
}

/** Tarjeta de producto de la tienda (referencia › page_02). */
@Component({
  selector: 'ui-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, UiIcon, UiBadge, UiStatusDot, UiButton, UiIconButton, CopPipe],
  template: `
    @let p = product();
    <!-- Fotos de proveedor con fondo blanco: placa gris clara + multiply, así el blanco desaparece en claro y en oscuro. -->
    <div class="placa-clara relative aspect-square overflow-hidden border-b border-line bg-surface-2">
      <img
        [ngSrc]="p.imagen"
        [alt]="p.nombre"
        fill
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        [priority]="priority()"
        class="object-contain p-space-lg mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
      />
      @if (p.badge) {
        <ui-badge class="absolute top-space-sm left-space-sm" [tone]="p.badgeTone ?? 'brand'" solid>{{ p.badge }}</ui-badge>
      }
      @if (p.etiqueta) {
        <span
          class="absolute right-space-sm bottom-space-sm inline-flex items-center gap-1 rounded-sm bg-sunken/90 px-2 py-1 text-label-sm font-semibold text-highlight"
        >
          @if (p.etiquetaIcon) {
            <ui-icon [name]="p.etiquetaIcon" [size]="14" />
          }
          {{ p.etiqueta }}
        </span>
      }
    </div>

    <div class="flex flex-1 flex-col gap-space-xs p-space-md">
      <div class="flex items-center justify-between gap-space-sm">
        <span class="eyebrow text-fg-subtle">{{ p.categoria }}</span>
        @if (p.compatibilidad) {
          <span class="inline-flex items-center gap-1 text-label-sm text-highlight">
            <ui-icon [name]="p.compatibilidadIcon ?? 'directions_car'" [size]="14" />{{ p.compatibilidad }}
          </span>
        }
      </div>
      <h3 class="text-title-md text-fg">
        <a [routerLink]="['/producto', p.slug]" class="after:absolute after:inset-0 hover:text-brand-text">{{ p.nombre }}</a>
      </h3>
      @if (p.spec) {
        <p class="inline-flex items-center gap-1 text-body-sm text-fg-muted">
          <ui-icon [name]="p.specIcon ?? 'memory'" [size]="16" />{{ p.spec }}
        </p>
      }
      @if (p.stock) {
        <p class="inline-flex items-center gap-space-xs text-body-sm text-fg-subtle">
          <ui-status-dot [class]="p.stock.disponible ? 'text-highlight' : 'text-danger'" />{{ p.stock.label }}
        </p>
      }

      <div class="mt-auto pt-space-md">
        @if (p.precioLabel) {
          <p class="text-body-sm text-fg-subtle">{{ p.precioLabel }}</p>
        }
        <p class="tnum text-headline-md font-bold text-fg">{{ p.precio | cop }} <span class="text-label-sm text-fg-subtle">COP</span></p>
      </div>

      <div class="relative z-10 mt-space-sm flex gap-space-sm">
        <button uiButton block type="button" [disabled]="p.stock?.disponible === false" (click)="add.emit(p)">
          <ui-icon name="add_shopping_cart" [size]="18" />Agregar
        </button>
        <button uiIconButton type="button" [attr.aria-label]="'Ver detalle de ' + p.nombre" (click)="info.emit(p)">
          <ui-icon name="info" />
        </button>
      </div>
    </div>
  `,
  host: {
    class:
      'group relative flex h-full flex-col overflow-hidden rounded-md border border-line bg-surface shadow-elev-1 transition-[border-color,box-shadow] duration-150 hover:border-brand hover:shadow-elev-2',
  },
})
export class UiProductCard {
  readonly product = input.required<UiProduct>();
  /** true para las primeras tarjetas visibles (LCP). */
  readonly priority = input(false, { transform: booleanAttribute });
  readonly add = output<UiProduct>();
  readonly info = output<UiProduct>();
}
