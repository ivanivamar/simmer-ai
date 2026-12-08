import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeKitchen } from '../../../testing/fake-kitchen';
import { FakePreferences } from '../../../testing/fake-preferences';
import { KitchenStore } from '../pantry/kitchen-store';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipeAiError } from '../../core/ai/ai-errors';
import { RecipeAi, type GenerateRecipeCall } from '../../core/ai/recipe-ai';
import { PreferencesService } from '../../core/preferences/preferences-service';
import type { AiResponse } from '../../core/recipes/recipe';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ToastService } from '../../shared/toast/toast-service';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { GenerationStore } from './generation-store';

describe('GenerationStore', () => {
  let store: GenerationStore;
  let recipes: FakeRecipes;
  let generate: ReturnType<typeof vi.fn<(call: GenerateRecipeCall) => Promise<AiResponse>>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  const recipe: AiResponse = { type: 'recipe', recipe: SAMPLE_RECIPE };
  const question: AiResponse = {
    type: 'question',
    question: { text: '¿Para cuántas personas?', options: ['2', '4'] },
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(async () => {
    recipes = new FakeRecipes();
    generate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        GenerationStore,
        { provide: RecipeAi, useValue: { generateRecipe: generate } },
        { provide: PreferencesService, useValue: new FakePreferences() },
        { provide: RecipesRepository, useValue: recipes },
        { provide: KitchenStore, useValue: new FakeKitchen() },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    store = TestBed.inject(GenerationStore);
  });

  it('no empieza sin petición ni sugerencia', async () => {
    store.start();
    await settle();
    expect(generate).not.toHaveBeenCalled();
    store.options.set({ suggestion: 'surprise' });
    generate.mockResolvedValue(recipe);
    store.start();
    await settle();
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('genera, guarda la receta, limpia el campo y abre la receta', async () => {
    generate.mockResolvedValue(recipe);
    store.draft.set('  algo con pollo ');
    store.options.set({ cuisine: 'India' });
    store.start();
    expect(navigate).toHaveBeenCalledWith('/nueva');
    expect(store.status()).toBe('generating');
    await settle();

    expect(generate.mock.calls[0][0]).toMatchObject({
      request: 'algo con pollo',
      options: { cuisine: 'India' },
    });
    expect(recipes.create).toHaveBeenCalledWith(SAMPLE_RECIPE, 'algo con pollo', {
      cuisine: 'India',
    });
    expect(navigate).toHaveBeenLastCalledWith('/recetas/r1', { replaceUrl: true });
    expect(TestBed.inject(ToastService).current()?.title).toBe('Guardada en tus recetas');
    expect(store.draft()).toBe('');
    expect(store.options()).toEqual({});
    expect(store.status()).toBe('idle');
  });

  it('pasa las respuestas a las preguntas de Simmer', async () => {
    generate.mockResolvedValueOnce(question).mockResolvedValueOnce(recipe);
    store.draft.set('cena');
    store.start();
    await settle();
    expect(store.status()).toBe('asking');
    expect(store.question()?.text).toBe('¿Para cuántas personas?');
    expect(store.questionNumber()).toBe(1);

    store.answer('4');
    await settle();
    expect(generate.mock.calls[1][0].answers).toEqual([
      { question: '¿Para cuántas personas?', answer: '4' },
    ]);
    expect(recipes.create).toHaveBeenCalled();
  });

  it('si falla, vuelve atrás, conserva la petición y ofrece reintentar', async () => {
    generate.mockRejectedValueOnce(new RecipeAiError('quota')).mockResolvedValueOnce(recipe);
    store.draft.set('algo con pollo');
    store.start();
    await settle();

    expect(store.status()).toBe('idle');
    expect(store.draft()).toBe('algo con pollo');
    expect(navigate).toHaveBeenLastCalledWith('/');
    const toast = TestBed.inject(ToastService).current();
    expect(toast?.text).toContain('límite de peticiones');

    toast?.action?.run();
    await settle();
    expect(recipes.create).toHaveBeenCalled();
  });

  it('al detener, no guarda nada y conserva la petición', async () => {
    let resolve!: (r: AiResponse) => void;
    generate.mockImplementation(() => new Promise((r) => (resolve = r)));
    store.draft.set('algo con pollo');
    store.start();
    await settle();
    store.cancel();
    resolve(recipe);
    await settle();

    expect(generate.mock.calls[0][0].signal?.aborted).toBe(true);
    expect(recipes.create).not.toHaveBeenCalled();
    expect(store.status()).toBe('idle');
    expect(store.draft()).toBe('algo con pollo');
  });
});
