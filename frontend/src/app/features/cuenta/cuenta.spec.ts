import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Cuenta } from './cuenta';
import { AuthService } from '../../core/auth/auth';
import { TiendaService } from '../../core/services/tienda.service';

describe('Alta con correo verificado', () => {
  it('solo ofrece la clave tras recibir permiso', () => {
    const auth = {
      activa: () => false,
      solicitarAlta: jasmine.createSpy().and.returnValue(of({ estado: 'solicitado' })),
      verificarAlta: jasmine.createSpy().and.returnValue(of({ permiso: 'prueba' })),
      registrar: jasmine.createSpy(),
    };
    TestBed.configureTestingModule({
      imports: [Cuenta],
      providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: AuthService, useValue: auth }, { provide: TiendaService, useValue: {} }],
    });
    const fixture = TestBed.createComponent(Cuenta);
    const root: HTMLElement = fixture.nativeElement;
    fixture.componentInstance['cambiarModo']('crear');
    fixture.detectChanges();
    const enviar = () => {
      root.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    const form = fixture.componentInstance['form'];
    form.controls.correo.setValue('alta@example.invalid');
    expect(root.querySelector('#c-clave')).toBeNull();
    const casilla = root.querySelector<HTMLInputElement>('app-autoriza-datos input')!;
    expect(casilla.checked).toBeFalse();
    enviar();
    expect(auth.solicitarAlta).not.toHaveBeenCalled();
    expect(root.querySelector('[role=alert]')!.textContent).toContain('autorización de datos');
    casilla.click();
    enviar();
    expect(auth.solicitarAlta).toHaveBeenCalledOnceWith('alta@example.invalid');
    expect(root.querySelector('#c-clave')).toBeNull();
    form.controls.codigo.setValue('simulado');
    enviar();
    expect(auth.verificarAlta).toHaveBeenCalledOnceWith('alta@example.invalid', 'simulado');
    expect(root.querySelector('#c-clave')).not.toBeNull();
    expect(auth.registrar).not.toHaveBeenCalled();
    fixture.componentInstance['cambiarModo']('crear');
    fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('app-autoriza-datos input')!.checked).toBeFalse();
    fixture.componentInstance['cambiarModo']('ingresar');
    fixture.detectChanges();
    expect(root.querySelector('app-autoriza-datos')).toBeNull();
  });
});
