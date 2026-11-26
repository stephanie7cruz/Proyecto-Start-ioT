import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { BrandService } from './brand.service';

@Component({ template: '' })
class Blank {}

describe('BrandService', () => {
  let router: Router;
  let service: BrandService;
  let doc: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(),
        provideRouter([
          { path: '', component: Blank },
          { path: 'tienda', data: { brand: 'tienda', title: 'Tienda' }, children: [{ path: ':cat', component: Blank, data: { title: 'GPS' } }] },
          { path: 'aw', component: Blank, data: { brand: 'agentwallet' } },
          { path: 'raro', component: Blank, data: { brand: 'no-existe' } },
        ]),
      ],
    });
    router = TestBed.inject(Router);
    service = TestBed.inject(BrandService);
    doc = TestBed.inject(DOCUMENT);
  });

  it('defaults to startiot', async () => {
    await router.navigateByUrl('/');
    expect(service.id()).toBe('startiot');
    expect(doc.documentElement.getAttribute('data-brand')).toBe('startiot');
  });

  it('applies the brand declared by the route and writes it on <html>', async () => {
    await router.navigateByUrl('/aw');
    expect(service.id()).toBe('agentwallet');
    expect(service.config().nombre).toBe('Edifica');
    expect(doc.documentElement.getAttribute('data-brand')).toBe('agentwallet');
  });

  it('inherits the brand from a parent route and merges data root → leaf', async () => {
    await router.navigateByUrl('/tienda/gps');
    expect(service.id()).toBe('tienda');
    expect(service.routeData()['title']).toBe('GPS');
  });

  it('ignores unknown brand ids', async () => {
    await router.navigateByUrl('/raro');
    expect(service.id()).toBe('startiot');
  });
});
