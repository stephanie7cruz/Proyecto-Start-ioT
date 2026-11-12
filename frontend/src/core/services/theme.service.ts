import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

/**
 * Modo claro/oscuro. El claro (fondo blanco) es el predeterminado.
 * Mantiene sincronizadas dos clases: `html.dark` (tokens + Tailwind) y `body.dark-theme`
 * (variables de las páginas originales de Start AI).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly storageKey = 'siot-theme-v2'; // clave nueva: la del front viejo forzaba oscuro

  readonly dark = signal(false);
  /** Marcas que siempre van en oscuro (DriveFlow) sin tocar la preferencia guardada. */
  private forzado = false;

  constructor() {
    if (this.isBrowser) {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(this.storageKey);
      } catch {}
      this.dark.set(stored === 'true');
    }
    this.apply();
  }

  toggleTheme(): void {
    this.dark.update((d) => !d);
    this.apply();
    if (this.isBrowser) {
      try {
        localStorage.setItem(this.storageKey, String(this.dark()));
      } catch {}
    }
  }

  forzarOscuro(on: boolean): void {
    this.forzado = on;
    this.apply();
  }

  isDarkTheme(): boolean {
    return this.dark();
  }

  private apply(): void {
    const dark = this.dark() || this.forzado;
    this.doc.documentElement.classList.toggle('dark', dark);
    this.doc.body?.classList.toggle('dark-theme', dark);
  }
}
