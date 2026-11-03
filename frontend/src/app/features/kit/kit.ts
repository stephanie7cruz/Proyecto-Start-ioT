import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ThemeService } from '../../../core/services/theme.service';
import { BrandId, ECOSISTEMA } from '../../core/brand/brands';
import { CartService } from '../../core/cart/cart.service';
import {
  UiAvatar,
  UiBadge,
  UiBreadcrumb,
  UiButton,
  UiCard,
  UiChip,
  UiCount,
  UiCtaBand,
  UiDrawer,
  UiEmptyState,
  UiFeatureCard,
  UiField,
  UiIcon,
  UiIconButton,
  UiInput,
  UiLogo,
  UiProduct,
  UiProductCard,
  UiSectionHeader,
  UiSegmented,
  UiSkeleton,
  UiStat,
  UiStatusPill,
  UiToggle,
} from '../../shared/ui';

/** Vitrina interna del sistema de diseño: cada componente en sus variantes, en cualquier marca y modo. */
@Component({
  selector: 'app-kit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    UiAvatar,
    UiBadge,
    UiBreadcrumb,
    UiButton,
    UiCard,
    UiChip,
    UiCount,
    UiCtaBand,
    UiDrawer,
    UiEmptyState,
    UiFeatureCard,
    UiField,
    UiIcon,
    UiIconButton,
    UiInput,
    UiLogo,
    UiProductCard,
    UiSectionHeader,
    UiSegmented,
    UiSkeleton,
    UiStat,
    UiStatusPill,
    UiToggle,
  ],
  templateUrl: './kit.html',
})
export class Kit {
  protected readonly theme = inject(ThemeService);
  protected readonly cart = inject(CartService);

  protected readonly marcas = ECOSISTEMA.map((m) => ({ label: m.label, value: m.id }));
  protected readonly marca = signal<string>('startiot');
  protected readonly ids = ECOSISTEMA.map((m) => m.id as BrandId);

  protected readonly activo = signal('carro');
  protected readonly activos = [
    { label: 'Carro', value: 'carro', icon: 'directions_car' },
    { label: 'Moto', value: 'moto', icon: 'two_wheeler' },
    { label: 'Camión', value: 'camion', icon: 'local_shipping' },
    { label: 'Inmueble', value: 'inmueble', icon: 'door_front' },
  ];
  protected readonly categorias = ['Todos', 'GPS', 'Cámaras', 'Control de acceso', 'Sensores', 'Accesorios'];
  protected readonly categoria = signal('Todos');
  protected readonly tracking = signal(true);
  protected readonly drawer = signal(false);
  protected readonly kitSeleccionado = signal(1);

  protected readonly productos: UiProduct[] = [
    {
      slug: 'gps-strt1',
      nombre: 'GPS Rastreador STRT1 4G',
      imagen: 'https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307015/STRT1.IMAGEN.061611_xekhkg.png',
      categoria: 'GPS',
      compatibilidad: 'Carro / Moto',
      spec: '4G LTE + apagado remoto',
      specIcon: 'power_settings_new',
      etiqueta: '4G LTE',
      etiquetaIcon: 'cell_tower',
      badge: 'Top ventas',
      stock: { label: 'En stock · despacho inmediato', disponible: true },
      precioLabel: 'Precio directo',
      precio: 185000,
    },
    {
      slug: 'gps-strt3',
      nombre: 'GPS Rastreador STRT3',
      imagen: 'https://res.cloudinary.com/dsr4y9xyl/image/upload/v1738307011/STRT3.IMAGEN.055928_aprt3t.png',
      categoria: 'GPS',
      compatibilidad: 'Camión',
      compatibilidadIcon: 'local_shipping',
      spec: 'Batería de respaldo',
      specIcon: 'battery_charging_full',
      badge: 'Nuevo',
      badgeTone: 'highlight',
      stock: { label: 'Agotado', disponible: false },
      precio: 210000,
    },
  ];
}
