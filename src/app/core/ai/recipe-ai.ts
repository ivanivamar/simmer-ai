import { inject, Service } from '@angular/core';
import { ensureAppCheck } from '../firebase/app-check';
import { FirebaseServices } from '../firebase/firebase';
import type { Category } from '../pantry/pantry';
import type { AiResponse, Recipe } from '../recipes/recipe';
import {
  buildCategorizePrompt,
  CATEGORIZE_INSTRUCTION,
  CATEGORIZE_SCHEMA,
  parseCategories,
} from './categorize';
import { classifyAiError, RecipeAiError } from './ai-errors';
import { parseAiResponse } from './parse-response';
import { type GenerationProgress, readProgress } from './progress';
import {
  type Answer,
  buildPrompt,
  buildRefinePrompt,
  type GenerationContext,
  type RefineContext,
  type RequestOptions,
  SYSTEM_INSTRUCTION,
} from './prompt';
import { RESPONSE_SCHEMA } from './recipe-schema';
import type { OpenSlot, Proposal } from '../planner/plan';
import {
  buildWeekMenuPrompt,
  parseWeekMenu,
  WEEK_MENU_INSTRUCTION,
  WEEK_MENU_SCHEMA,
} from './week-menu';

/** Modelo por defecto; Remote Config («recipe_model») puede cambiarlo sin publicar. */
export const DEFAULT_MODEL = 'gemini-3.8-flash';

/** Si el modelo no empieza a responder en este tiempo, se corta (el SDK espera 3 min). */
const REQUEST_TIMEOUT_MS = 60_000;

const TIMEOUT_DETAIL = 'no respondió a tiempo';

/** Errores pasajeros del servidor que merece la pena reintentar (no los cortes por tiempo). */
function isBusy(error: RecipeAiError): boolean {
  return (
    error.kind === 'overloaded' || (error.kind === 'unavailable' && error.detail !== TIMEOUT_DETAIL)
  );
}

/** Espera, pero se corta si el usuario detiene la generación. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new RecipeAiError('cancelled'));
      },
      { once: true },
    );
  });
}

/** Lo común a cualquier petición: progreso en streaming y botón de detener. */
interface StreamCall {
  onProgress?: (progress: GenerationProgress) => void;
  signal?: AbortSignal;
}

export interface GenerateRecipeCall extends StreamCall {
  request: string;
  options: RequestOptions;
  context: GenerationContext;
  answers?: Answer[];
  /** Que no pregunte nada (por ejemplo, al escribir una receta del menú de la semana). */
  noQuestions?: boolean;
}

export interface ProposeMenuCall {
  slots: OpenSlot[];
  context: GenerationContext;
  signal?: AbortSignal;
}

export interface RefineRecipeCall extends StreamCall {
  /** La receta tal como está ahora. */
  recipe: Recipe;
  /** El cambio pedido, en lenguaje natural. */
  request: string;
  context: RefineContext;
  answers?: Answer[];
}

/**
 * Único punto de acceso al modelo. Las pantallas no saben qué proveedor hay
 * detrás: si cambia, solo cambia este archivo.
 */
@Service()
export class RecipeAi {
  private readonly app = inject(FirebaseServices).app;
  private modelPromise?: Promise<import('firebase/ai').GenerativeModel>;
  private categoryModelPromise?: Promise<import('firebase/ai').GenerativeModel>;
  private menuModelPromise?: Promise<import('firebase/ai').GenerativeModel>;

  /** Esperas antes de reintentar cuando Gemini está saturado o falla el servidor. */
  retryDelays: readonly number[] = [2_000, 6_000];

  /**
   * Pide una receta (o una pregunta) en streaming. Si la respuesta no cumple el
   * esquema, reintenta una vez; si Gemini está saturado, reintenta con espera.
   * Los errores llegan como RecipeAiError.
   */
  async generateRecipe(call: GenerateRecipeCall): Promise<AiResponse> {
    const prompt = buildPrompt(call.request, call.options, call.context, call.answers);
    return this.request(
      call.noQuestions ? `${prompt}\n\nNo hagas preguntas: genera ya la receta.` : prompt,
      call,
    );
  }

  /**
   * Pide un cambio sobre una receta: devuelve la receta completa nueva (la app
   * calcula qué ha cambiado) o una pregunta si el cambio es ambiguo.
   */
  async refineRecipe(call: RefineRecipeCall): Promise<AiResponse> {
    return this.request(
      buildRefinePrompt(call.recipe, call.request, call.context, call.answers),
      call,
    );
  }

  /**
   * Asigna una categoría de la despensa a cada ingrediente, en una sola
   * llamada pequeña y sin streaming. Sin reintentos: si falla, la despensa
   * vuelve a intentarlo más tarde.
   */
  async categorize(names: string[]): Promise<Category[]> {
    if (names.length === 0) return [];
    try {
      const model = await this.categoryModel();
      const result = await model.generateContent(buildCategorizePrompt(names), {
        timeout: REQUEST_TIMEOUT_MS,
      });
      return parseCategories(result.response.text(), names.length);
    } catch (error) {
      throw this.report(error);
    }
  }

  /**
   * Propone un plato (solo título, descripción y cocina) para cada hueco libre
   * de la semana, en una llamada pequeña sin streaming. Las recetas completas
   * se escriben después, al confirmar cada hueco.
   */
  async proposeMenu(call: ProposeMenuCall): Promise<Proposal[]> {
    if (call.slots.length === 0) return [];
    return this.withRetries(call.signal, async () => {
      const model = await this.menuModel();
      const result = await model.generateContent(buildWeekMenuPrompt(call.slots, call.context), {
        signal: call.signal,
        timeout: REQUEST_TIMEOUT_MS,
      });
      return parseWeekMenu(result.response.text(), call.slots.length);
    });
  }

  private request(prompt: string, call: StreamCall): Promise<AiResponse> {
    return this.withRetries(call.signal, () => this.attempt(prompt, call));
  }

  /**
   * Reintenta una vez si la respuesta no cumple el esquema y, con espera, si
   * Gemini está saturado. Los errores salen como RecipeAiError.
   */
  private async withRetries<T>(signal: AbortSignal | undefined, run: () => Promise<T>): Promise<T> {
    let invalidRetried = false;
    let busyRetries = 0;
    for (;;) {
      try {
        return await run();
      } catch (error) {
        const classified = this.report(error, signal);
        if (signal?.aborted) throw classified;
        if (classified.kind === 'invalid' && !invalidRetried) {
          invalidRetried = true;
          continue;
        }
        if (isBusy(classified) && busyRetries < this.retryDelays.length) {
          await wait(this.retryDelays[busyRetries++], signal);
          continue;
        }
        throw classified;
      }
    }
  }

  /** Clasifica el error y deja el original en la consola para diagnosticar. */
  private report(error: unknown, signal?: AbortSignal) {
    let classified = classifyAiError(error);
    // Solo es «detenida» si la paró el usuario; si no, la cortó el SDK (tiempo agotado).
    if (classified.kind === 'cancelled' && !signal?.aborted) {
      classified = new RecipeAiError('unavailable', error, TIMEOUT_DETAIL);
    }
    if (classified.kind !== 'cancelled') console.error('[Simmer IA]', classified.kind, error);
    return classified;
  }

  private async attempt(prompt: string, call: StreamCall): Promise<AiResponse> {
    const model = await this.model();
    const result = await model.generateContentStream(prompt, {
      signal: call.signal,
      timeout: REQUEST_TIMEOUT_MS,
    });
    let text = '';
    for await (const chunk of result.stream) {
      text += chunk.text();
      call.onProgress?.(readProgress(text));
    }
    if (call.signal?.aborted) throw new RecipeAiError('cancelled');
    return parseAiResponse(text);
  }

  private model() {
    this.modelPromise ??= this.createModel(SYSTEM_INSTRUCTION, RESPONSE_SCHEMA, 0.9).catch(
      (error) => {
        this.modelPromise = undefined;
        throw error;
      },
    );
    return this.modelPromise;
  }

  private categoryModel() {
    this.categoryModelPromise ??= this.createModel(
      CATEGORIZE_INSTRUCTION,
      CATEGORIZE_SCHEMA,
      0,
    ).catch((error) => {
      this.categoryModelPromise = undefined;
      throw error;
    });
    return this.categoryModelPromise;
  }

  private menuModel() {
    this.menuModelPromise ??= this.createModel(WEEK_MENU_INSTRUCTION, WEEK_MENU_SCHEMA, 1).catch(
      (error) => {
        this.menuModelPromise = undefined;
        throw error;
      },
    );
    return this.menuModelPromise;
  }

  private async createModel(
    systemInstruction: string,
    schema: Record<string, unknown>,
    temperature: number,
  ) {
    // Carga diferida: el SDK de IA solo se descarga al usarlo por primera vez.
    const [{ getAI, getGenerativeModel, ThinkingLevel, GoogleAIBackend }, modelName] =
      await Promise.all([import('firebase/ai'), this.modelName()]);
    await ensureAppCheck(this.app);
    const ai = getAI(this.app, { backend: new GoogleAIBackend() });
    return getGenerativeModel(ai, {
      model: modelName,
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        temperature,
        // Ni una receta ni una clasificación necesitan razonamiento largo:
        // pensar poco hace que responda en segundos en vez de medio minuto.
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  }

  private async modelName(): Promise<string> {
    try {
      const { getRemoteConfig, fetchAndActivate, getValue } =
        await import('firebase/remote-config');
      const config = getRemoteConfig(this.app);
      config.settings.minimumFetchIntervalMillis = 60 * 60 * 1000;
      config.defaultConfig = { recipe_model: DEFAULT_MODEL };
      await fetchAndActivate(config).catch(() => false);
      return getValue(config, 'recipe_model').asString() || DEFAULT_MODEL;
    } catch {
      return DEFAULT_MODEL;
    }
  }
}
