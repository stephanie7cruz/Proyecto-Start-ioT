import { Component, inject } from '@angular/core';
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
  }
}
