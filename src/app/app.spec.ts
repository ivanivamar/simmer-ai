import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FakeAuth } from '../testing/fake-auth';
import { FakeKitchen } from '../testing/fake-kitchen';
import { FakePreferences } from '../testing/fake-preferences';
import { FakeRecipes } from '../testing/fake-recipes';
import { FakePlans } from '../testing/fake-plans';
import { PlansRepository } from './core/planner/plans-repository';
import { PantryRepository } from './core/pantry/pantry-repository';
import { PlannerStore } from './features/planner/planner-store';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth-service';
import { RecipeAi } from './core/ai/recipe-ai';
import { PreferencesService } from './core/preferences/preferences-service';
import { RecipesRepository } from './core/recipes/recipes-repository';
import { GenerationStore } from './features/generate/generation-store';
import { OwnerArea } from './features/owner/owner-area';
import { KitchenStore } from './features/pantry/kitchen-store';

describe('rutas de la app', () => {
  let auth: FakeAuth;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: AuthService, useValue: auth }],
    });
    // La zona con sesión provee sus servicios con Firestore; en los tests, en memoria.
    TestBed.overrideComponent(OwnerArea, {
      set: {
        providers: [
          { provide: PreferencesService, useValue: new FakePreferences() },
          { provide: RecipesRepository, useValue: new FakeRecipes() },
          { provide: RecipeAi, useValue: {} },
          { provide: KitchenStore, useValue: new FakeKitchen() },
          { provide: PlansRepository, useValue: new FakePlans() },
          { provide: PantryRepository, useValue: {} },
          GenerationStore,
          PlannerStore,
        ],
      },
    });
  });

  const path = () => TestBed.inject(Location).path();
  const heading = (harness: RouterTestingHarness) =>
    harness.routeNativeElement
      ?.querySelector('main h1, app-sign-in-page h1')
      ?.textContent?.replace(/\s+/g, ' ')
      .trim();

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
      expect(heading(harness)).toBe('¿Qué cocinamos hoy?');
    });

    it('sin generación en curso, /nueva vuelve a Recetas', async () => {
      await RouterTestingHarness.create('/nueva');
      await new Promise((r) => setTimeout(r));
      expect(path()).toBe('/recetas');
    });

    it.each([
      ['/recetas', '¿Qué cocinamos hoy?'],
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
      const current = (selector: string) =>
        [...(harness.routeNativeElement?.querySelectorAll(selector) ?? [])].map((a) =>
          a.textContent?.trim(),
        );
      // La sección en la barra superior y en las pestañas; la lista, en el selector.
      expect(current('nav[aria-label="Secciones"] [aria-current="page"]')).toEqual([
        'Despensa',
        'Despensa',
      ]);
      expect(current('app-kitchen-header [aria-current="page"]')).toEqual(['Compra']);
    });

    it('no vuelve a mostrar la pantalla de entrada', async () => {
      await RouterTestingHarness.create('/entrar');
      expect(path()).toBe('/recetas');
    });
  });
});
