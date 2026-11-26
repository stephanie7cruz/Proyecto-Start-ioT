import { ChangeDetectionStrategy, Component, RESPONSE_INIT, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterLink } from '@angular/router';
import { BrandService } from '../../core/brand/brand.service';
import { UiBreadcrumb, UiButton, UiEmptyState, UiIcon } from '../../shared/ui';

/**
 * Página provisional: permite recorrer toda la estructura (headers, footers, marcas) mientras
 * se construyen las páginas de la referencia. Toma título, icono y texto de `data` de la ruta.
 */
@Component({
  selector: 'app-pendiente',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiBreadcrumb, UiButton, UiEmptyState, UiIcon],
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <ui-breadcrumb [items]="[{ label: 'Inicio', link: '/' }, { label: title() }]" />
      <h1 class="sr-only">{{ title() }}</h1>
      <ui-empty-state [icon]="icon()" [title]="title()" [text]="text()">
        <a uiButton [routerLink]="brand.config().inicio"><ui-icon name="home" [size]="18" />Ir al inicio</a>
        <a uiButton variant="outline" routerLink="/tienda"><ui-icon name="storefront" [size]="18" />Ver la tienda</a>
      </ui-empty-state>
    </div>
  `,
})
export class Pendiente {
  protected readonly brand = inject(BrandService);

  constructor() {
    // En el servidor, la ruta comodín responde 404 (no 200) para que los buscadores no indexen páginas inexistentes.
    const respuesta = inject(RESPONSE_INIT, { optional: true });
    if (respuesta && inject(ActivatedRoute).snapshot.data['noEncontrada']) respuesta.status = 404;
  }
  protected readonly title = computed(() => (this.brand.routeData()['title'] as string) ?? 'Sección');
  protected readonly icon = computed(() => (this.brand.routeData()['icon'] as string) ?? 'construction');
  protected readonly text = computed(
    () =>
      (this.brand.routeData()['text'] as string) ??
      'Esta página se está construyendo sobre el nuevo sistema de diseño. La estructura, el header y el footer ya son los definitivos.',
  );
}
