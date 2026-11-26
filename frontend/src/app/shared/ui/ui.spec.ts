import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UiButton } from './button';
import { UiDrawer } from './drawer';
import { CopPipe } from './misc';
import { UiSegmented } from './segmented';

@Component({
  imports: [UiButton, UiSegmented, UiDrawer],
  template: `
    <button id="primary" uiButton>Primario</button>
    <a id="outline" uiButton variant="outline" size="lg" block>Outline</a>
    <ui-segmented label="Modo" [items]="items" [(value)]="modo" />
    <button id="opener" type="button" (click)="open.set(true)">Abrir</button>
    <ui-drawer [(open)]="open" title="Menú"><a id="inside" href="#">Dentro</a></ui-drawer>
  `,
})
class Host {
  items = [
    { label: 'Uno', value: 'a' },
    { label: 'Dos', value: 'b' },
    { label: 'Tres', value: 'c' },
  ];
  modo = signal('a');
  open = signal(false);
}

describe('UI kit', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Host);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
  });

  afterEach(() => el.remove());

  it('uiButton maps variant, size and block to token classes', () => {
    const primary = el.querySelector('#primary')!;
    expect(primary.classList).toContain('bg-action'); // degradado de acción de la línea
    expect(primary.classList).toContain('h-11');
    const outline = el.querySelector('#outline')!;
    expect(outline.classList).toContain('border-line-strong');
    expect(outline.classList).toContain('h-12');
    expect(outline.classList).toContain('w-full');
  });

  it('ui-segmented selects on click and moves with arrow keys (wrapping)', async () => {
    const radios = () => Array.from(el.querySelectorAll<HTMLButtonElement>('[role=radio]'));
    expect(radios()[0].getAttribute('aria-checked')).toBe('true');

    radios()[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.modo()).toBe('b');

    const group = el.querySelector('[role=radiogroup]')!;
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.modo()).toBe('a');

    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.modo()).toBe('c');
    expect(radios()[2].tabIndex).toBe(0);
    expect(radios()[0].tabIndex).toBe(-1);
  });

  it('ui-drawer opens as modal dialog and syncs back when closed natively (Esc)', async () => {
    const dialog = el.querySelector('dialog')!;
    expect(dialog.open).toBeFalse();

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(dialog.open).toBeTrue();
    expect(document.documentElement.style.overflow).toBe('hidden');

    dialog.close(); // lo mismo que hace el navegador con Esc
    dialog.dispatchEvent(new Event('close'));
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('cop pipe formats Colombian pesos without decimals', () => {
    const pipe = new CopPipe();
    expect(pipe.transform(185000)).toBe('$185.000');
    expect(pipe.transform(null)).toBe('');
  });
});
