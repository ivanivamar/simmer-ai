import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeKitchen } from '../../../testing/fake-kitchen';
import { FakePlans } from '../../../testing/fake-plans';
import { FakePreferences } from '../../../testing/fake-preferences';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipeAiError } from '../../core/ai/ai-errors';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { PlansRepository } from '../../core/planner/plans-repository';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ToastService } from '../../shared/toast/toast-service';
import { KitchenStore } from '../pantry/kitchen-store';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { PlannerStore } from './planner-store';

describe('PlannerStore', () => {
  let store: PlannerStore;
  let plans: FakePlans;
  let recipes: FakeRecipes;
  let kitchen: FakeKitchen;
  let ai: { proposeMenu: ReturnType<typeof vi.fn>; generateRecipe: ReturnType<typeof vi.fn> };
  let writeShopping: ReturnType<typeof vi.fn>;
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  const toast = () => TestBed.inject(ToastService).current();

  beforeEach(() => {
    // Jueves 12 de noviembre de 2026 a la una: semana 2026-W46, del 9 al 15.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-12T13:00:00'));
    plans = new FakePlans();
    recipes = new FakeRecipes();
    kitchen = new FakeKitchen();
    writeShopping = vi.fn(async () => undefined);
    ai = {
      proposeMenu: vi.fn(async ({ slots }: { slots: unknown[] }) =>
        slots.map((_, i) => ({
          title: `Plato ${i + 1}`,
          description: 'Rico.',
          cuisine: 'Italiana',
        })),
      ),
      generateRecipe: vi.fn(async () => ({ type: 'recipe', recipe: SAMPLE_RECIPE })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        PlannerStore,
        { provide: PlansRepository, useValue: plans },
        { provide: RecipesRepository, useValue: recipes },
        { provide: KitchenStore, useValue: kitchen },
        { provide: PantryRepository, useValue: { writeShopping } },
        { provide: PreferencesService, useValue: new FakePreferences() },
        { provide: RecipeAi, useValue: ai },
      ],
    });
    store = TestBed.inject(PlannerStore);
  });

  afterEach(() => vi.useRealTimers());

  it('enseña la semana actual, con hoy marcado y los días pasados', () => {
    expect(store.weekId()).toBe('2026-W46');
    expect(store.range()).toBe('Del 9 al 15 de noviembre');
    const days = store.days()!;
    expect(days.map((d) => d.date)[0]).toBe('2026-11-09');
    expect(days[3]).toMatchObject({ name: 'Jueves', today: true, past: false });
    expect(days[2].past).toBe(true);
    expect(store.empty()).toBe(true);
  });

  it('navega entre semanas y vuelve a la actual', () => {
    store.nextWeek();
    expect(store.weekId()).toBe('2026-W47');
    store.previousWeek();
    store.previousWeek();
    expect(store.range()).toBe('Del 2 al 8 de noviembre');
    store.thisWeek();
    expect(store.isCurrentWeek()).toBe(true);
  });

  it('asigna una receta, la enseña en su hueco y la quita', async () => {
    const id = await recipes.create(SAMPLE_RECIPE, 'x');
    store.assign('2026-11-13', 'dinner', id);
    const friday = store.days()![4];
    expect(friday.meals[1].view).toMatchObject({ kind: 'recipe', recipe: { id } });
    expect(plans.setSlots).toHaveBeenCalledWith('2026-W46', {
      '2026-11-13_dinner': { recipeId: id },
    });
    store.clear('2026-11-13_dinner');
    expect(store.empty()).toBe(true);
  });

  it('propone platos solo para los huecos libres desde hoy', async () => {
    const id = await recipes.create(SAMPLE_RECIPE, 'x');
    store.assign('2026-11-12', 'lunch', id);
    await store.proposeMenu();
    const slots = ai.proposeMenu.mock.calls[0][0].slots;
    // Jueves cena + viernes a domingo (3 × 2) = 7 huecos; los días pasados no.
    expect(slots).toHaveLength(7);
    expect(slots[0]).toEqual({ key: '2026-11-12_dinner', date: '2026-11-12', meal: 'dinner' });
    expect(store.proposals()).toHaveLength(7);
    expect(store.days()![3].meals[1].view).toMatchObject({
      kind: 'proposal',
      proposal: { title: 'Plato 1' },
    });
  });

  it('al preparar una idea escribe la receta sin preguntas, la guarda y la pone en el hueco', async () => {
    await plans.setSlots('2026-W46', {
      '2026-11-13_lunch': {
        proposal: { title: 'Risotto', description: 'Cremoso.', cuisine: 'Italiana' },
      },
    });
    await store.prepare('2026-11-13_lunch');
    expect(ai.generateRecipe.mock.calls[0][0]).toMatchObject({
      request: 'Risotto. Cremoso.',
      options: { cuisine: 'Italiana' },
      noQuestions: true,
    });
    expect(recipes.create).toHaveBeenCalledWith(SAMPLE_RECIPE, 'Risotto. Cremoso.', {
      cuisine: 'Italiana',
    });
    expect(store.days()![4].meals[0].view.kind).toBe('recipe');
    expect(store.preparing().size).toBe(0);
  });

  it('si falla al preparar, deja la idea y avisa', async () => {
    ai.generateRecipe.mockRejectedValueOnce(new RecipeAiError('overloaded'));
    await plans.setSlots('2026-W46', {
      '2026-11-13_lunch': { proposal: { title: 'Risotto', description: '', cuisine: '' } },
    });
    await store.prepare('2026-11-13_lunch');
    expect(store.days()![4].meals[0].view.kind).toBe('proposal');
    expect(toast()?.title).toBe('No se pudo preparar «Risotto»');
  });

  it('prepara todas las ideas una tras otra', async () => {
    await plans.setSlots('2026-W46', {
      '2026-11-13_lunch': { proposal: { title: 'Uno', description: '', cuisine: '' } },
      '2026-11-14_dinner': { proposal: { title: 'Dos', description: '', cuisine: '' } },
    });
    await store.prepareAll();
    expect(ai.generateRecipe).toHaveBeenCalledTimes(2);
    expect(store.proposals()).toHaveLength(0);
  });

  it('dice qué toca hoy: la comida a mediodía', async () => {
    const id = await recipes.create(SAMPLE_RECIPE, 'x');
    store.assign('2026-11-12', 'dinner', id);
    expect(store.todayMeal()).toMatchObject({ meal: 'dinner', recipe: { id } });
    store.assign('2026-11-12', 'lunch', id);
    expect(store.todayMeal()?.meal).toBe('lunch');
  });

  it('añade a la compra lo que falta de las recetas de la semana', async () => {
    const id = await recipes.create(SAMPLE_RECIPE, 'x');
    store.assign('2026-11-13', 'dinner', id);
    store.weekShopping();
    await settle();
    // Sin despensa, todos los ingredientes de la receta de ejemplo.
    expect(writeShopping).toHaveBeenCalledTimes(SAMPLE_RECIPE.ingredients.length);
    expect(toast()?.title).toBe(
      `${SAMPLE_RECIPE.ingredients.length} ingredientes añadidos a la compra`,
    );
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    toast()?.action?.run();
    expect(navigate).toHaveBeenCalledWith('/despensa/compra');
  });

  it('avisa si la semana no tiene recetas para la compra', () => {
    store.weekShopping();
    expect(writeShopping).not.toHaveBeenCalled();
    expect(toast()?.title).toBe('Aún no hay recetas en esta semana');
  });
});
