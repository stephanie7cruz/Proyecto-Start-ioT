import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { Billing } from './billing';

describe('Billing', () => {
  let component: Billing;
  let fixture: ComponentFixture<Billing>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Billing],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Billing);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no envía el lead sin la autorización de datos y la incluye al enviarlo', () => {
    Object.assign(component, { fullName: 'Ana', email: 'ana@example.invalid', phoneLocal: '3000000000', company: 'Demo', industry: 'otro', mainChallenge: 'Prueba' });
    expect(component.isFormValid()).toBeFalse();
    component.acepta.setValue(true);
    expect(component.isFormValid()).toBeTrue();
    const http = TestBed.inject(HttpTestingController);
    component.submitRequest();
    const req = http.expectOne((r) => r.url.endsWith('/api/leads'));
    expect(JSON.parse(req.request.body).aceptaDatos).toBeTrue();
    req.flush('{"success":true,"id":"LEAD-1"}');
  });
});
