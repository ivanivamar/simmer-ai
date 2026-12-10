import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeKitchen } from '../../../testing/fake-kitchen';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { FakePlans } from '../../../testing/fake-plans';
import { PlansRepository } from '../../core/planner/plans-repository';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { PlannerStore } from '../planner/planner-store';
import { KitchenStore } from '../pantry/kitchen-store';
import { RecipeAiError } from '../../core/ai/ai-errors';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { DEFAULT_PREFERENCES } from '../../core/preferences/preferences';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { type AiResponse, type Recipe, recipeOf } from '../../core/recipes/recipe';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ConfirmService } from '../../shared/confirm/confirm-service';
import { ToastService } from '../../shared/toast/toast-service';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { RecipePage } from './recipe-page';

describe('RecipePage', () => {
  beforeEach(() => {
    refine = vi.fn();
  });

  let recipes: FakeRecipes;
  let navigate: ReturnType<typeof vi.spyOn>;
  let kitchen: FakeKitchen;
  let plans: FakePlans;
  let refine: ReturnType<typeof vi.fn<() => Promise<AiResponse>>>;

  /** «Más picante y sin leche de coco», como en la maqueta. */
  const spicier = (): Recipe => {
    const next = structuredClone(SAMPLE_RECIPE);
    next.ingredients[2] = { name: 'Tomate triturado', quantity: 200, unit: 'g', inPantry: false };
    next.ingredients[3] = { ...next.ingredients[3], quantity: 3 };
    next.steps[2] = { ...next.steps[2], text: 'Vierte el tomate y deja hervir suave 10 minutos.' };
    return next;
  };

  async function render() {
    recipes = new FakeRecipes();
    kitchen = new FakeKitchen();
    plans = new FakePlans();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RecipesRepository, useValue: recipes },
        { provide: RecipeAi, useValue: { refineRecipe: refine } },
        { provide: PreferencesService, useValue: { preferences: () => DEFAULT_PREFERENCES } },
        { provide: KitchenStore, useValue: kitchen },
        { provide: PlansRepository, useValue: plans },
        { provide: PantryRepository, useValue: {} },
        PlannerStore,
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const id = await recipes.create(SAMPLE_RECIPE, 'algo con pollo');
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      el.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
    return { fixture, el, id, button };
  }

  it('marca y desmarca la receta como favorita', async () => {
    const { fixture, id, button } = await render();
    expect(button('Añadir a favoritas').getAttribute('aria-pressed')).toBe('false');
    button('Añadir a favoritas').click();
    await fixture.whenStable();
    expect(recipes.update).toHaveBeenCalledWith(id, { favorite: true });
    expect(button('Quitar de favoritas').getAttribute('aria-pressed')).toBe('true');
  });

  it('guarda la valoración', async () => {
    const { fixture, id, button } = await render();
    button('No me gustó').click();
    await fixture.whenStable();
    expect(recipes.update).toHaveBeenCalledWith(id, { rating: -1 });
    expect(button('No me gustó').getAttribute('aria-pressed')).toBe('true');
  });

  it('elimina la receta tras confirmar y vuelve a la lista', async () => {
    const { fixture, el, id, button } = await render();
    button('Más opciones').click();
    await fixture.whenStable();
    const item = el.querySelector<HTMLButtonElement>('[role="menuitem"].danger')!;
    expect(item.textContent?.trim()).toBe('Eliminar la receta');
    item.click();
    await fixture.whenStable();

    const confirm = TestBed.inject(ConfirmService);
    expect(confirm.pending()?.title).toBe('¿Eliminar esta receta?');
    expect(el.querySelector('[role="menu"]')).toBeNull();
    confirm.answer(true);
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/recetas');
    expect(recipes.remove).toHaveBeenCalledWith(id);
    expect(plans.removeRecipe).toHaveBeenCalledWith(id);
    expect(TestBed.inject(ToastService).current()?.title).toBe('Receta eliminada');
  });

  it('no elimina nada si se cancela', async () => {
    const { fixture, el, button } = await render();
    button('Más opciones').click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('[role="menuitem"].danger')!.click();
    await fixture.whenStable();
    TestBed.inject(ConfirmService).answer(false);
    await fixture.whenStable();
    expect(recipes.remove).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  async function askForChange(
    fixture: { whenStable(): Promise<unknown> },
    el: HTMLElement,
    text = 'Más picante y sin leche de coco',
  ) {
    const field = el.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Pide un cambio a la IA"]',
    )!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('[aria-label="Enviar el cambio"]')!.click();
    await fixture.whenStable();
  }

  it('aplica el cambio, marca lo que cambió y guarda la versión anterior', async () => {
    refine.mockResolvedValue({ type: 'recipe', recipe: spicier() });
    const { fixture, el, id } = await render();
    await askForChange(fixture, el);

    expect(refine).toHaveBeenCalledWith(
      expect.objectContaining({ request: 'Más picante y sin leche de coco' }),
    );
    expect(recipes.applyChange).toHaveBeenCalledWith(
      id,
      SAMPLE_RECIPE,
      spicier(),
      'Más picante y sin leche de coco',
    );
    expect(el.querySelector('.change')?.textContent).toContain('«Más picante y sin leche de coco»');
    // La lista está plegada: se despliega para ver todas las marcas.
    const more = el.querySelector<HTMLButtonElement>('.more')!;
    expect(more.textContent?.trim()).toBe('Ver los 6 ingredientes');
    more.click();
    await fixture.whenStable();
    const rows = [...el.querySelectorAll('.ingredients li')].map((li) =>
      [...li.children]
        .filter((cell) => !cell.classList.contains('buy'))
        .map((cell) => cell.textContent!.trim())
        .join(' | '),
    );
    expect(rows).toEqual([
      'Pechuga de pollo | 400 g',
      'Arroz basmati | 200 g',
      'Leche de coco | Quitado | 200 ml',
      'Tomate triturado | Nuevo | 200 g',
      'Curry en polvo | Antes 2 cdas | 3 cdas',
      'Cebolla | 1',
      'Sal | Al gusto',
    ]);
    expect(
      el.querySelector('[aria-label="Paso 3: Añade la leche de coco, cambiado"]'),
    ).not.toBeNull();
    expect(el.querySelector<HTMLTextAreaElement>('textarea')!.placeholder).toBe(
      'Pide otro cambio…',
    );
  });

  it('al deshacer, la receta queda idéntica a la original y sin marcas', async () => {
    refine.mockResolvedValue({ type: 'recipe', recipe: spicier() });
    const { fixture, el, id } = await render();
    await askForChange(fixture, el);
    [...el.querySelectorAll<HTMLButtonElement>('.change button')]
      .find((b) => b.textContent?.trim() === 'Deshacer')!
      .click();
    await fixture.whenStable();

    const recipe = recipes.list().find((r) => r.id === id)!;
    expect(recipeOf(recipe)).toEqual(SAMPLE_RECIPE);
    expect(recipe.lastChange).toBeNull();
    expect(el.querySelector('.change')).toBeNull();
    expect(el.querySelector('.mark')).toBeNull();
  });

  it('dar el cambio por bueno quita las marcas y conserva la receta nueva', async () => {
    refine.mockResolvedValue({ type: 'recipe', recipe: spicier() });
    const { fixture, el, id, button } = await render();
    await askForChange(fixture, el);
    button('Quitar las marcas del cambio').click();
    await fixture.whenStable();

    expect(recipes.clearChange).toHaveBeenCalledWith(id);
    expect(recipeOf(recipes.list()[0])).toEqual(spicier());
    expect(el.querySelector('.mark')).toBeNull();
  });

  it('si Simmer pregunta, sigue con la respuesta', async () => {
    refine
      .mockResolvedValueOnce({
        type: 'question',
        question: { text: '¿Cuánto picante?', options: ['Poco', 'Mucho'] },
      })
      .mockResolvedValueOnce({ type: 'recipe', recipe: spicier() });
    const { fixture, el } = await render();
    await askForChange(fixture, el, 'Más picante');
    expect(el.querySelector('h1')?.textContent).toBe('¿Cuánto picante?');

    el.querySelector<HTMLButtonElement>('.option')!.click();
    await fixture.whenStable();
    [...el.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.includes('Siguiente'))!
      .click();
    await fixture.whenStable();

    expect(refine).toHaveBeenLastCalledWith(
      expect.objectContaining({ answers: [{ question: '¿Cuánto picante?', answer: 'Poco' }] }),
    );
    expect(recipes.applyChange).toHaveBeenCalled();
  });

  it('si falla, no toca la receta y conserva lo escrito', async () => {
    refine.mockRejectedValue(new RecipeAiError('quota'));
    const { fixture, el } = await render();
    await askForChange(fixture, el);

    expect(recipes.applyChange).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).current()?.title).toBe('No se pudo cambiar la receta');
    expect(el.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe(
      'Más picante y sin leche de coco',
    );
  });

  it('si Simmer devuelve la misma receta, no guarda nada', async () => {
    refine.mockResolvedValue({ type: 'recipe', recipe: structuredClone(SAMPLE_RECIPE) });
    const { fixture, el } = await render();
    await askForChange(fixture, el);
    expect(recipes.applyChange).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).current()?.title).toBe('Simmer no ha cambiado nada');
  });

  it('marca lo que falta de la despensa y lo manda a la compra', async () => {
    const { fixture, el, id } = await render();
    kitchen.pantryList.set([
      { id: 'p1', name: 'Arroz', nameKey: 'arroz basmati', category: 'dry', createdAt: null },
    ]);
    kitchen.shoppingList.set([
      {
        id: 's1',
        name: 'Cebolla',
        nameKey: 'cebolla',
        quantity: 1,
        unit: 'ud',
        checked: false,
        sourceRecipeIds: [],
        createdAt: null,
      },
    ]);
    await fixture.whenStable();

    const row = (name: string) =>
      [...el.querySelectorAll('.ingredients li')].find((li) => li.textContent?.includes(name))!;
    expect(row('Arroz basmati').querySelector('.buy')).toBeNull();
    expect(row('Leche de coco').querySelector('.buy')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('[aria-label="Más raciones"]')!.click();
    await fixture.whenStable();
    row('Pechuga de pollo').querySelector<HTMLButtonElement>('.buy')!.click();
    expect(kitchen.addToShopping).toHaveBeenCalledWith({
      name: 'Pechuga de pollo',
      quantity: 600,
      unit: 'g',
      recipeId: id,
    });
  });
});
