import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { RecipeAiError } from '../../core/ai/ai-errors';
import type { GenerationProgress } from '../../core/ai/progress';
import { type Answer, MAX_QUESTIONS } from '../../core/ai/prompt';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { type AiQuestion, recipeOf } from '../../core/recipes/recipe';
import { diffRecipes } from '../../core/recipes/recipe-diff';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { ToastService } from '../../shared/toast/toast-service';
import { KitchenStore } from '../pantry/kitchen-store';

export type ChangeStatus = 'idle' | 'working' | 'asking';

const EMPTY_PROGRESS: GenerationProgress = {
  asking: false,
  title: null,
  ingredientCount: null,
  stepsDone: false,
};

/**
 * Cambio pedido a Simmer sobre una receta guardada: petición → preguntas →
 * progreso → receta cambiada con marcas y «Deshacer». Vive con la página de
 * la receta; si se sale de ella, el cambio en curso se detiene.
 */
@Service({ autoProvided: false })
export class ChangeStore {
  private readonly ai = inject(RecipeAi);
  private readonly prefs = inject(PreferencesService);
  private readonly repo = inject(RecipesRepository);
  private readonly toasts = inject(ToastService);
  private readonly kitchen = inject(KitchenStore);

  /** Texto del campo «Pide un cambio». */
  readonly draft = signal('');

  private readonly currentStatus = signal<ChangeStatus>('idle');
  private readonly currentProgress = signal<GenerationProgress>(EMPTY_PROGRESS);
  private readonly currentQuestion = signal<AiQuestion | null>(null);
  private readonly currentAnswers = signal<Answer[]>([]);
  private readonly currentRequest = signal('');

  readonly status = this.currentStatus.asReadonly();
  readonly progress = this.currentProgress.asReadonly();
  readonly question = this.currentQuestion.asReadonly();
  readonly request = this.currentRequest.asReadonly();
  readonly questionNumber = computed(() => this.currentAnswers().length + 1);
  readonly maxQuestions = MAX_QUESTIONS;

  private abort?: AbortController;
  private recipe?: StoredRecipe;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abort?.abort());
  }

  /** Pide a Simmer el cambio escrito en el campo sobre esta receta. */
  start(recipe: StoredRecipe): void {
    const request = this.draft().trim();
    if (!request || this.currentStatus() !== 'idle') return;
    this.recipe = recipe;
    this.currentRequest.set(request);
    this.currentAnswers.set([]);
    void this.run();
  }

  answer(text: string): void {
    const question = this.currentQuestion();
    const answer = text.trim();
    if (!question || !answer || this.currentStatus() !== 'asking') return;
    this.currentAnswers.update((answers) => [...answers, { question: question.text, answer }]);
    void this.run();
  }

  /** Detiene el cambio; la receta y lo escrito quedan como estaban. */
  cancel(): void {
    this.abort?.abort();
    this.reset();
  }

  /** Vuelve a la versión anterior y quita las marcas. */
  undo(recipe: StoredRecipe): void {
    const change = recipe.lastChange;
    if (!change) return;
    this.watch(this.repo.undoChange(recipe.id, change.previous), 'No se pudo deshacer el cambio');
  }

  /** Da el cambio por bueno: quita las marcas. */
  accept(recipe: StoredRecipe): void {
    if (!recipe.lastChange) return;
    this.watch(this.repo.clearChange(recipe.id), 'No se pudo guardar');
  }

  private async run(): Promise<void> {
    const recipe = this.recipe;
    if (!recipe) return;
    this.abort?.abort();
    const abort = (this.abort = new AbortController());
    this.currentStatus.set('working');
    this.currentQuestion.set(null);
    this.currentProgress.set(EMPTY_PROGRESS);

    try {
      const response = await this.ai.refineRecipe({
        recipe,
        request: this.currentRequest(),
        answers: this.currentAnswers(),
        context: { preferences: this.prefs.preferences(), pantry: this.kitchen.pantryNames() },
        onProgress: (progress) => this.currentProgress.set(progress),
        signal: abort.signal,
      });
      if (abort.signal.aborted) return;

      if (response.type === 'question') {
        this.currentQuestion.set(response.question);
        this.currentStatus.set('asking');
        return;
      }

      const previous = recipeOf(recipe);
      this.reset();
      if (!diffRecipes(previous, response.recipe).hasChanges) {
        this.toasts.show({
          kind: 'info',
          title: 'Simmer no ha cambiado nada',
          text: 'Prueba a pedirlo de otra forma.',
          duration: 5000,
        });
        return;
      }
      this.draft.set('');
      // Como al guardar, no se espera: sin conexión se aplica en local al momento.
      this.watch(
        this.repo.applyChange(recipe.id, previous, response.recipe, this.currentRequest()),
        'No se pudo guardar el cambio',
      );
    } catch (error) {
      if (abort.signal.aborted) return;
      this.reset();
      this.toasts.show({
        kind: 'error',
        title: 'No se pudo cambiar la receta',
        text: error instanceof RecipeAiError ? error.message : 'Vuelve a intentarlo en un momento.',
        action: { label: 'Reintentar', run: () => this.start(recipe) },
      });
    }
  }

  private watch(write: Promise<void>, title: string): void {
    write.catch(() =>
      this.toasts.show({
        kind: 'error',
        title,
        text: 'Comprueba la conexión e inténtalo de nuevo.',
        duration: 6000,
      }),
    );
  }

  private reset(): void {
    this.currentStatus.set('idle');
    this.currentQuestion.set(null);
    this.currentProgress.set(EMPTY_PROGRESS);
  }
}
