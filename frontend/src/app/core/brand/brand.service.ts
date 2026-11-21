import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, Data, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from '../../../core/services/theme.service';
import { BRANDS, BrandId } from './brands';

/**
 * Marca activa según la ruta (`data.brand` de la ruta más profunda que la declare).
 * Escribe `data-brand` en <html>: en SSR el HTML ya sale con la paleta correcta, sin destello.
 */
@Injectable({ providedIn: 'root' })
export class BrandService {
  private readonly doc = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);

  readonly id = signal<BrandId>('startiot');
  readonly config = computed(() => BRANDS[this.id()]);
  /** `data` de la ruta activa, mezclado de raíz a hoja (title, legacy…). */
  readonly routeData = signal<Data>({});

  constructor() {
    const router = inject(Router);
    router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      const root = router.routerState.snapshot.root;
      this.routeData.set(BrandService.mergedData(root));
      this.set(BrandService.fromSnapshot(root));
    });
  }

  set(id: BrandId): void {
    this.id.set(id);
    this.doc.documentElement.setAttribute('data-brand', id);
    // DriveFlow y la agencia (Start AI) son siempre oscuros: es parte de su identidad.
    this.theme.forzarOscuro(id === 'driveflow' || id === 'start-ai');
  }

  static mergedData(root: ActivatedRouteSnapshot): Data {
    let data: Data = {};
    for (let r: ActivatedRouteSnapshot | null = root; r; r = r.firstChild) data = { ...data, ...r.data };
    return data;
  }

  static fromSnapshot(root: ActivatedRouteSnapshot): BrandId {
    let brand: BrandId = 'startiot';
    for (let r: ActivatedRouteSnapshot | null = root; r; r = r.firstChild) {
      const b = r.data['brand'] as BrandId | undefined;
      if (b && b in BRANDS) brand = b;
    }
    return brand;
  }
}
