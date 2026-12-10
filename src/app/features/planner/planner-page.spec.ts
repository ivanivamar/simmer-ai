import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FakeKitchen } from '../../../testing/fake-kitchen';
import { FakePlans } from '../../../testing/fake-plans';
import { FakePreferences } from '../../../testing/fake-preferences';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { PlansRepository } from '../../core/planner/plans-repository';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { KitchenStore } from '../pantry/kitchen-store';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { PlannerPage } from './planner-page';
import { PlannerStore } from './planner-store';

describe('PlannerPage', () => {
  let plans: FakePlans;
  let recipes: FakeRecipes;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-12T13:00:00'));
    plans = new FakePlans();
    recipes = new FakeRecipes();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        PlannerStore,
        { provide: PlansRepository, useValue: plans },
        { provide: RecipesRepository, useValue: recipes },
        { provide: KitchenStore, useValue: new FakeKitchen() },
        { provide: PantryRepository, useValue: {} },
        { provide: PreferencesService, useValue: new FakePreferences() },
        { provide: RecipeAi, useValue: {} },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  async function render() {
    const fixture = TestBed.createComponent(PlannerPage);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const text = () => el.textContent?.replace(/\s+/g, ' ') ?? '';
    return { fixture, el, text };
  }

  it('con la semana vacía invita a generar el menú o elegir a mano', async () => {
    const { fixture, el, text } = await render();
    expect(text()).toContain('Del 9 al 15 de noviembre');
    expect(text()).toContain('Esta semana está sin planificar');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('a mano'))!.click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.day')).toHaveLength(7);
    expect(el.querySelectorAll('.slot--empty')).toHaveLength(14);
  });

  it('elige una receta guardada para un hueco libre', async () => {
    const id = await recipes.create(SAMPLE_RECIPE, 'x');
    await plans.setSlots('2026-W46', { '2026-11-09_lunch': { recipeId: id } });
    const { fixture, el, text } = await render();
    expect(text()).toContain(SAMPLE_RECIPE.title);
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir receta: Viernes 13, cena"]')!.click();
    await fixture.whenStable();
    expect(text()).toContain('Viernes 13 · cena');
    [...el.querySelectorAll<HTMLButtonElement>('app-recipe-picker .list button')][0].click();
    await fixture.whenStable();
    expect(plans.setSlots).toHaveBeenLastCalledWith('2026-W46', {
      '2026-11-13_dinner': { recipeId: id },
    });
  });

  it('enseña las ideas de Simmer con su botón para preparar la receta', async () => {
    await plans.setSlots('2026-W46', {
      '2026-11-13_lunch': { proposal: { title: 'Risotto', description: 'Cremoso.', cuisine: '' } },
    });
    const { el, text } = await render();
    expect(text()).toContain('Simmer te propone 1 plato.');
    expect(text()).toContain('Comida · idea de Simmer');
    expect(el.querySelector('[aria-label="Preparar la receta de Risotto"]')).not.toBeNull();
  });
});
