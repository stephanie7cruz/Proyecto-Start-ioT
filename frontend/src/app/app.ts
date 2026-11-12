import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '../core/services/theme.service';
import { BrandService } from './core/brand/brand.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    // Se crean antes de la primera navegación: marca en <html data-brand> y modo claro/oscuro.
    inject(BrandService);
    inject(ThemeService);
    // Origen del cliente (utm_*): viaja con el pedido al CRM para atribución por canal.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const utm = [...new URLSearchParams(location.search)].filter(([k]) => k.startsWith('utm_'));
      try {
        if (utm.length) sessionStorage.setItem('siot-utm', new URLSearchParams(utm).toString().slice(0, 200));
      } catch {}
    }
  }
}
