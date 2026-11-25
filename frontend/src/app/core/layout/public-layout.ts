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
    <main id="contenido" class="flex-1" [class.legacy-sa]="!!brand.routeData()['legacy']">
      <router-outlet />
    </main>
    @if (!pantalla()) { <app-site-footer /> }
  `,
  host: { '[class]': "pantalla() ? 'flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden' : 'flex min-h-dvh flex-col'" },
})
export class PublicLayout {
  protected readonly brand = inject(BrandService);
  /** Páginas de herramienta (data.pantallaCompleta): caben en una pantalla en escritorio, sin pie ni scroll. */
  protected readonly pantalla = computed(() => !!this.brand.routeData()['pantallaCompleta']);
}
