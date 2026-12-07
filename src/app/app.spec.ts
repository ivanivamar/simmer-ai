import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('rutas de la app', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('abre Recetas al entrar en la raíz', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(TestBed.inject(Location).path()).toBe('/recetas');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Recetas');
  });

  it.each([
    ['/recetas', 'Recetas'],
    ['/despensa', 'Despensa'],
    ['/despensa/compra', 'Compra'],
    ['/semana', 'Semana'],
  ])('carga la página de %s', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
  });

  it('redirige una ruta desconocida a Recetas', async () => {
    await RouterTestingHarness.create('/no-existe');
    expect(TestBed.inject(Location).path()).toBe('/recetas');
  });
});
