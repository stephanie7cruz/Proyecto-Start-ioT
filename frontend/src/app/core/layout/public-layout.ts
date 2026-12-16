import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BrandService } from '../brand/brand.service';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * Layout del portal y de los sub-sitios: barra del ecosistema + header + contenido + footer.
 * Las páginas originales de Start AI (data.legacy) se envuelven en .legacy-sa para conservar su SCSS.
 */
@Component({
  selector: 'app-public-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SiteHeader, SiteFooter],
  template: `
    <app-site-header />
    <main id="contenido" class="flex-1" [class]="pantalla() ? 'flex min-h-0 flex-col' : ''" [class.legacy-sa]="!!brand.routeData()['legacy']">
      <router-outlet />
    </main>
    @if (!pantalla()) { <app-site-footer /> }
  `,
  // Pantalla completa también en celular (IOT-KIT-02): la página no se desplaza, solo la lista dentro del panel.
  host: { '[class]': "pantalla() ? 'flex h-dvh flex-col overflow-hidden' : 'flex min-h-dvh flex-col'" },
})
export class PublicLayout {
  protected readonly brand = inject(BrandService);
  /** Páginas de herramienta (data.pantallaCompleta): caben en una pantalla, sin pie ni scroll de página. */
  protected readonly pantalla = computed(() => !!this.brand.routeData()['pantallaCompleta']);
}
