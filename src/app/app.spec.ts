import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FakeAuth } from '../testing/fake-auth';
import { FakePreferences } from '../testing/fake-preferences';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth-service';
import { PreferencesService } from './core/preferences/preferences-service';
import { Shell } from './features/shell/shell';

describe('rutas de la app', () => {
  let auth: FakeAuth;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: AuthService, useValue: auth }],
    });
    // El armazón provee sus propias preferencias (Firestore); en los tests, en memoria.
    TestBed.overrideComponent(Shell, {
      set: { providers: [{ provide: PreferencesService, useValue: new FakePreferences() }] },
    });
  });

  const path = () => TestBed.inject(Location).path();
  const heading = (harness: RouterTestingHarness) =>
    harness.routeNativeElement?.querySelector('main h1, app-sign-in-page h1')?.textContent?.trim();

  describe('sin sesión', () => {
    it.each(['/', '/recetas', '/despensa', '/despensa/compra', '/semana', '/no-existe'])(
      'lleva %s a la pantalla de entrada',
      async (url) => {
        const harness = await RouterTestingHarness.create(url);
        expect(path()).toBe('/entrar');
        expect(heading(harness)).toBe('Recetas a tu medida');
      },
    );
  });

  describe('con una cuenta que no es la propietaria', () => {
    it('no deja pasar de la pantalla de entrada', async () => {
      auth.signInAs('otra', false);
      await RouterTestingHarness.create('/recetas');
      expect(path()).toBe('/entrar');
    });
  });

  describe('con la cuenta propietaria', () => {
    beforeEach(() => auth.signInAs('propietario', true));

    it('abre Recetas al entrar en la raíz', async () => {
      const harness = await RouterTestingHarness.create('/');
      expect(path()).toBe('/recetas');
      expect(heading(harness)).toBe('Recetas');
    });

    it.each([
      ['/recetas', 'Recetas'],
      ['/despensa', 'Despensa'],
      ['/despensa/compra', 'Compra'],
      ['/semana', 'Semana'],
    ])('carga la página de %s', async (url, title) => {
      const harness = await RouterTestingHarness.create(url);
      expect(heading(harness)).toBe(title);
    });

    it('redirige una ruta desconocida a Recetas', async () => {
      await RouterTestingHarness.create('/no-existe');
      expect(path()).toBe('/recetas');
    });

    it('marca la sección actual en las pestañas', async () => {
      const harness = await RouterTestingHarness.create('/despensa/compra');
      const current = harness.routeNativeElement?.querySelectorAll('[aria-current="page"]');
      expect([...(current ?? [])].map((a) => a.textContent?.trim())).toEqual([
        'Despensa',
        'Despensa',
      ]);
    });

    it('no vuelve a mostrar la pantalla de entrada', async () => {
      await RouterTestingHarness.create('/entrar');
      expect(path()).toBe('/recetas');
    });
  });
});
