import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FakePreferences } from '../../../testing/fake-preferences';
import { FakeKitchen } from '../../../testing/fake-kitchen';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { KitchenStore } from '../pantry/kitchen-store';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { GenerationStore } from './generation-store';
import { RequestChips } from './request-chips';
import { requestSummary } from './request-summary';
import { DEFAULT_PREFERENCES } from '../../core/preferences/preferences';

describe('RequestChips', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        GenerationStore,
        { provide: RecipeAi, useValue: {} },
        { provide: PreferencesService, useValue: new FakePreferences() },
        { provide: RecipesRepository, useValue: new FakeRecipes() },
        { provide: KitchenStore, useValue: new FakeKitchen() },
      ],
    });
    const fixture = TestBed.createComponent(RequestChips);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const chip = (start: string) =>
      [...el.querySelectorAll('button')].find((b) => b.textContent!.trim().startsWith(start))!;
    return { fixture, chip, store: TestBed.inject(GenerationStore) };
  }

  it('cada toque pasa al valor siguiente y al final vuelve a vacío', async () => {
    const { fixture, chip, store } = await render();
    const tap = async () => {
      chip('Nivel').click();
      await fixture.whenStable();
      return chip('Nivel').textContent!.trim();
    };
    expect(await tap()).toBe('Nivel · Principiante');
    expect(await tap()).toBe('Nivel · Intermedio');
    expect(await tap()).toBe('Nivel · Avanzado');
    expect(store.options()).toEqual({ skillLevel: 'advanced' });
    expect(await tap()).toBe('Nivel');
    expect(store.options()).toEqual({});
  });

  it('«Sin límite» de tiempo cuenta como elegido', async () => {
    const { fixture, chip, store } = await render();
    for (let i = 0; i < 4; i++) {
      chip('Tiempo').click();
      await fixture.whenStable();
    }
    expect(store.options()).toEqual({ maxMinutes: null });
    expect(chip('Tiempo').getAttribute('aria-pressed')).toBe('true');
  });

  it('las sugerencias se marcan de una en una', async () => {
    const { fixture, chip, store } = await render();
    chip('Cena en 20 min').click();
    chip('Sorpréndeme').click();
    await fixture.whenStable();
    expect(store.options().suggestion).toBe('surprise');
    expect(chip('Cena en 20 min').getAttribute('aria-pressed')).toBe('false');
    chip('Sorpréndeme').click();
    expect(store.options().suggestion).toBeUndefined();
  });
});

describe('requestSummary', () => {
  it('resume las opciones elegidas con las preferencias por defecto', () => {
    expect(requestSummary({}, DEFAULT_PREFERENCES)).toBe('Intermedio · Hasta 30 min');
    expect(
      requestSummary(
        { cuisine: 'India', maxMinutes: null, suggestion: 'surprise' },
        DEFAULT_PREFERENCES,
      ),
    ).toBe('India · Intermedio · Sin límite de tiempo · Sorpréndeme');
  });
});
