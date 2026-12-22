import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { EMPRESA, whatsapp } from '../brand/empresa';
import { LogoMarca, MarcaLogo, UiIcon } from '../../shared/ui';

interface Enlace { label: string; link?: string; href?: string }

const EDIFICA = `${environment.edificaUrl}/login?redirect=${encodeURIComponent('/checkout?ref=STARTIOT')}&ref=STARTIOT`;

/** Footer oscuro del paraguas: cierre comercial, las 4 marcas con sus enlaces, ayuda y garantías. Continúa el navbar. */
@Component({
  selector: 'app-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LogoMarca, UiIcon],
  template: `
    <div class="page-container">
      <section class="cierre">
        <div>
          <h2 class="cierre-titulo">Empieza por lo que más te importa.</h2>
          <p class="cierre-texto">Tu casa, tu flota o tu operación. Te asesoramos sin costo y avanzas a tu ritmo, con equipos y software que respaldamos nosotros mismos.</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <a routerLink="/personaliza" class="boton boton-claro"><ui-icon name="shield" [size]="18" />Arma tu kit de seguridad</a>
          <a routerLink="/contacto" class="boton boton-borde"><ui-icon name="chat" [size]="18" />Habla con un asesor</a>
        </div>
      </section>

      <div class="marcas">
        @for (m of marcas; track m.logo) {
          <nav [attr.aria-label]="m.nombre" class="flex flex-col gap-4">
            <sio-logo [marca]="m.logo" [compacto]="true" class="h-7!" />
            <p class="lema">{{ m.lema }}</p>
            <ul class="flex flex-col gap-1">
              @for (e of m.enlaces; track e.label) {
                <li>
                  @if (e.href) {
                    <a [href]="e.href" class="enlace">{{ e.label }}</a>
                  } @else {
                    <a [routerLink]="e.link" class="enlace">{{ e.label }}</a>
                  }
                </li>
              }
            </ul>
          </nav>
        }
        <nav aria-label="Ayuda" class="flex flex-col gap-4">
          <p class="ayuda-titulo">Ayuda</p>
          <ul class="flex flex-col gap-1">
            @for (e of ayuda; track e.label) {
              <li><a [routerLink]="e.link" class="enlace">{{ e.label }}</a></li>
            }
          </ul>
        </nav>
      </div>

      <div class="empresa">
        <p><strong>{{ empresa.razonSocial }}</strong> · NIT {{ empresa.nit }} · {{ empresa.domicilio }}</p>
        <p class="flex flex-wrap gap-x-6">
          <a [href]="whatsapp()" target="_blank" rel="noopener" class="enlace"><ui-icon name="chat" [size]="16" class="mr-1.5" />WhatsApp {{ empresa.telefono }}</a>
          <a [href]="'mailto:' + empresa.correo" class="enlace"><ui-icon name="mail" [size]="16" class="mr-1.5" />{{ empresa.correo }}</a>
        </p>
      </div>
      <div class="base">
        <p>© {{ year }} {{ empresa.razonSocial }}. Todos los derechos reservados.</p>
        <ul class="flex flex-wrap gap-x-6 gap-y-2">
          <li class="garantia"><ui-icon name="chat" [size]="16" />Pides por WhatsApp y te confirmamos la entrega</li>
          <li class="garantia"><ui-icon name="local_shipping" [size]="16" />Envíos a toda Colombia</li>
          <li class="garantia"><ui-icon name="verified_user" [size]="16" />Garantía de fábrica</li>
        </ul>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; background: var(--x-noche); color: var(--x-tinta); }
    .cierre { display: grid; gap: 2rem; align-items: end; padding: 4.5rem 0 3.5rem; border-bottom: 1px solid var(--x-vidrio-borde); }
    @media (min-width: 1024px) { .cierre { grid-template-columns: 1.3fr 1fr; } .cierre > :last-child { justify-content: flex-end; } }
    .cierre-titulo { font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.05; font-weight: 700; letter-spacing: -0.03em; max-width: 16ch; }
    .cierre-texto { margin-top: 1rem; max-width: 52ch; font-size: 1.0625rem; line-height: 1.6; color: var(--x-tinta-suave); }
    .boton { display: inline-flex; align-items: center; gap: .5rem; height: 3rem; padding: 0 1.25rem; border-radius: .625rem; font-weight: 600; transition: background-color .2s, border-color .2s; }
    .boton-claro { background: var(--x-tinta); color: var(--x-grafito); }
    .boton-claro:hover { background: var(--x-papel); }
    .boton-borde { border: 1px solid var(--x-vidrio-borde); color: var(--x-tinta); }
    .boton-borde:hover { border-color: var(--x-tinta-suave); }
    .marcas { display: grid; gap: 2.5rem 2rem; padding: 3.5rem 0; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); }
    .lema { font-size: .875rem; line-height: 1.5; color: var(--x-tinta-suave); max-width: 26ch; }
    .ayuda-titulo { height: 1.75rem; display: flex; align-items: center; font-weight: 600; }
    .enlace { display: inline-flex; min-height: 2.75rem; align-items: center; font-size: .9375rem; color: var(--x-tinta-suave); transition: color .2s; }
    .enlace:hover { color: var(--x-tinta); }
    a:focus-visible { outline: 2px solid var(--x-reactor); outline-offset: 3px; border-radius: .25rem; }
    .empresa { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 2rem; padding: 1.25rem 0; border-top: 1px solid var(--x-vidrio-borde); font-size: .875rem; color: var(--x-tinta-suave); }
    .empresa strong { color: var(--x-tinta); font-weight: 600; }
    .base { display: flex; flex-wrap: wrap; gap: 1rem 2rem; justify-content: space-between; padding: 1.5rem 0 2rem; border-top: 1px solid var(--x-vidrio-borde); font-size: .875rem; color: var(--x-tinta-suave); }
    .garantia { display: inline-flex; align-items: center; gap: .4rem; }
  `,
})
export class SiteFooter {
  protected readonly year = new Date().getFullYear();
  protected readonly empresa = EMPRESA;
  protected readonly whatsapp = () => whatsapp();
  protected readonly marcas: { logo: MarcaLogo; nombre: string; lema: string; enlaces: Enlace[] }[] = [
    {
      logo: 'startiot', nombre: 'Start IoT', lema: 'Seguridad electrónica para tu casa, tu negocio y tus vehículos.',
      enlaces: [
        { label: 'Tienda', link: '/tienda' },
        { label: 'Rastreo GPS', link: '/tienda/gps' },
        { label: 'Cámaras', link: '/tienda/camara' },
        { label: 'Cerraduras inteligentes', link: '/tienda/cerradura' },
        { label: 'Arma tu kit', link: '/personaliza' },
      ],
    },
    {
      logo: 'startai', nombre: 'Start AI', lema: 'Software e IA que le quitan el trabajo manual a tu operación.',
      enlaces: [
        { label: 'Pide un diagnóstico', link: '/servicios' },
        { label: 'Módulos', link: '/modulos' },
        { label: 'Cotiza tu software', link: '/billing' },
      ],
    },
    {
      logo: 'edifica', nombre: 'Edifica', lema: 'Tus finanzas en orden y tus metas con fecha.',
      enlaces: [
        { label: 'Conoce Edifica', link: '/soluciones/edifica' },
        { label: 'Crea tu cuenta en Edifica', href: EDIFICA },
      ],
    },
    {
      logo: 'driveflow', nombre: 'DriveFlow', lema: 'Tu moto, monitoreada y al día.',
      enlaces: [
        { label: 'Conoce DriveFlow', link: '/soluciones/driveflow' },
        { label: 'Únete a la lista de espera', link: '/soluciones/driveflow' },
      ],
    },
  ];
  protected readonly ayuda: Enlace[] = [
    { label: 'Contacto y soporte', link: '/contacto' },
    { label: 'Sigue tu pedido', link: '/pedido' },
    { label: 'Manuales de uso', link: '/manuales' },
    { label: 'Mi cuenta', link: '/cuenta' },
    { label: 'Devoluciones y garantía', link: '/legal/devoluciones' },
    { label: 'Términos y condiciones', link: '/legal/terminos' },
    { label: 'Privacidad y datos', link: '/legal/privacidad' },
  ];
}
