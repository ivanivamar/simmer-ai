import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RecipeAiError } from '../../core/ai/ai-errors';
import type { GenerationProgress } from '../../core/ai/progress';
import { type Answer, MAX_QUESTIONS, type RequestOptions } from '../../core/ai/prompt';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { AREA_BASE } from '../../core/layout/area-base';
import { PreferencesService } from '../../core/preferences/preferences-service';
import type { AiQuestion } from '../../core/recipes/recipe';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ToastService } from '../../shared/toast/toast-service';
import { KitchenStore } from '../pantry/kitchen-store';

export type GenerationStatus = 'idle' | 'generating' | 'asking' | 'saving';

const EMPTY_PROGRESS: GenerationProgress = {
  asking: false,
  title: null,
  ingredientCount: null,
  stepsDone: false,
};

/**
 * Flujo de generación: petición → preguntas → progreso → receta guardada.
 * Vive mientras hay sesión, así que la petición en curso y el borrador del
 * campo sobreviven a los cambios de pantalla.
 */
@Service({ autoProvided: false })
export class GenerationStore {
  private readonly ai = inject(RecipeAi);
  private readonly prefs = inject(PreferencesService);
  private readonly recipes = inject(RecipesRepository);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly base = inject(AREA_BASE);
  private readonly kitchen = inject(KitchenStore);

  /** Texto del campo de petición, compartido por todas las pantallas. */
  readonly draft = signal('');
  /** Opciones elegidas con las chips para la próxima receta. */
  readonly options = signal<RequestOptions>({});

  private readonly currentStatus = signal<GenerationStatus>('idle');
  private readonly currentProgress = signal<GenerationProgress>(EMPTY_PROGRESS);
  private readonly currentQuestion = signal<AiQuestion | null>(null);
  private readonly currentAnswers = signal<Answer[]>([]);
  private readonly currentRequest = signal('');

  readonly status = this.currentStatus.asReadonly();
  readonly progress = this.currentProgress.asReadonly();
  readonly question = this.currentQuestion.asReadonly();
  readonly request = this.currentRequest.asReadonly();
  /** Número de la pregunta actual (1, 2 o 3). */
  readonly questionNumber = computed(() => this.currentAnswers().length + 1);
  readonly maxQuestions = MAX_QUESTIONS;
  readonly canSend = computed(() => this.draft().trim() !== '' || !!this.options().suggestion);

  private abort?: AbortController;
  private origin = `${this.base}/recetas`;
  private requestOptions: RequestOptions = {};

  /** Empieza una receta con el borrador y las opciones actuales. */
  start(): void {
    if (!this.canSend() || this.currentStatus() !== 'idle') return;
    this.origin = this.router.url.startsWith(`${this.base}/nueva`)
      ? `${this.base}/recetas`
      : this.router.url;
    this.currentRequest.set(this.draft().trim());
    this.requestOptions = { ...this.options() };
    this.currentAnswers.set([]);
    void this.router.navigateByUrl(`${this.base}/nueva`);
    void this.run();
  }

  /** Responde a la pregunta de Simmer y sigue generando. */
  answer(text: string): void {
    const question = this.currentQuestion();
    const answer = text.trim();
    if (!question || !answer || this.currentStatus() !== 'asking') return;
    this.currentAnswers.update((answers) => [...answers, { question: question.text, answer }]);
    void this.run();
  }

  /** Detiene la generación y vuelve a donde estaba, con la petición intacta. */
  cancel(): void {
    this.abort?.abort();
    this.reset();
    void this.router.navigateByUrl(this.origin);
  }

  private async run(): Promise<void> {
    this.abort?.abort();
    const abort = (this.abort = new AbortController());
    this.currentStatus.set('generating');
    this.currentQuestion.set(null);
    this.currentProgress.set(EMPTY_PROGRESS);

    try {
      const response = await this.ai.generateRecipe({
        request: this.currentRequest(),
        options: this.requestOptions,
        answers: this.currentAnswers(),
        context: {
          preferences: this.prefs.preferences(),
          pantry: this.kitchen.pantryNames(),
          ...(await this.recipes.history()),
        },
        onProgress: (progress) => this.currentProgress.set(progress),
        signal: abort.signal,
      });
      if (abort.signal.aborted) return;

      if (response.type === 'question') {
        this.currentQuestion.set(response.question);
        this.currentStatus.set('asking');
        return;
      }

      this.currentStatus.set('saving');
      const id = await this.recipes.create(
        response.recipe,
        this.currentRequest(),
        this.requestOptions,
      );
      this.draft.set('');
      this.options.set({});
      this.reset();
      await this.router.navigateByUrl(`${this.base}/recetas/${id}`, { replaceUrl: true });
      this.toasts.show({
        kind: 'info',
        title: 'Guardada en tus recetas',
        duration: 4000,
      });
    } catch (error) {
      if (abort.signal.aborted) return;
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    const message =
      error instanceof RecipeAiError
        ? error.message
        : 'No se pudo guardar la receta. Vuelve a intentarlo.';
    // Se recupera la petición en el campo para poder reintentar o cambiarla.
    this.draft.set(this.currentRequest());
    this.reset();
    void this.router.navigateByUrl(this.origin);
    this.toasts.show({
      kind: 'error',
      title: 'No se pudo generar la receta',
      text: message,
      action: { label: 'Reintentar', run: () => this.start() },
    });
  }

  private reset(): void {
    this.currentStatus.set('idle');
    this.currentQuestion.set(null);
    this.currentProgress.set(EMPTY_PROGRESS);
  }
}
