import { AppCheckError } from '../firebase/app-check';
import { TestBed } from '@angular/core/testing';
import { SAMPLE_RECIPE } from '../../features/dev/sample-recipe';
import { FirebaseServices } from '../firebase/firebase';
import { DEFAULT_PREFERENCES } from '../preferences/preferences';
import { classifyAiError, RecipeAiError } from './ai-errors';
import { InvalidAiResponse } from './parse-response';
import { RecipeAi } from './recipe-ai';

const call = {
  request: 'algo con pollo',
  options: {},
  context: {
    preferences: DEFAULT_PREFERENCES,
    pantry: [],
    recentTitles: [],
    likedTitles: [],
    dislikedTitles: [],
  },
};

describe('RecipeAi', () => {
  let ai: RecipeAi;
  let attempt: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: FirebaseServices, useValue: { app: {} } }],
    });
    ai = TestBed.inject(RecipeAi);
    attempt = vi.fn();
    (ai as unknown as { attempt: typeof attempt }).attempt = attempt;
    ai.retryDelays = [0, 0];
  });

  const overloaded = {
    code: 'fetch-error',
    customErrorData: { status: 429 },
    message: 'Error fetching from https://x: [429 ] Gemini Developer API is overloaded.',
  };

  it('si Gemini está saturado, reintenta con espera', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt
      .mockRejectedValueOnce(overloaded)
      .mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(ai.generateRecipe(call)).resolves.toMatchObject({ type: 'recipe' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('se rinde tras los reintentos y avisa de la saturación', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt.mockRejectedValue(overloaded);
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'overloaded' });
    expect(attempt).toHaveBeenCalledTimes(3);
  });

  it('un cambio usa el mismo camino, con la receta en el prompt', async () => {
    attempt.mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(
      ai.refineRecipe({ recipe: SAMPLE_RECIPE, request: 'más picante', context: call.context }),
    ).resolves.toMatchObject({ type: 'recipe' });
    expect(attempt.mock.calls[0][0]).toContain('Cambio pedido: más picante');
    expect(attempt.mock.calls[0][0]).toContain(SAMPLE_RECIPE.title);
  });

  it('devuelve la respuesta validada', async () => {
    attempt.mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(ai.generateRecipe(call)).resolves.toEqual({
      type: 'recipe',
      recipe: SAMPLE_RECIPE,
    });
  });

  it('reintenta una vez si la respuesta no cumple el esquema', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt
      .mockRejectedValueOnce(new InvalidAiResponse('x'))
      .mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(ai.generateRecipe(call)).resolves.toMatchObject({ type: 'recipe' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('no reintenta más de una vez', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt.mockRejectedValue(new InvalidAiResponse('x'));
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'invalid' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('no reintenta otros errores', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt.mockRejectedValue({ customErrorData: { status: 429 } });
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'quota' });
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it('un corte que no pidió el usuario no se muestra como «detenida»', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    attempt.mockRejectedValue(new DOMException('timeout', 'AbortError'));
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'unavailable' });
  });

  it('si la para el usuario, sí es «detenida»', async () => {
    const abort = new AbortController();
    abort.abort();
    attempt.mockRejectedValue(new DOMException('stop', 'AbortError'));
    await expect(ai.generateRecipe({ ...call, signal: abort.signal })).rejects.toMatchObject({
      kind: 'cancelled',
    });
  });
});

describe('classifyAiError', () => {
  it.each([
    [{ customErrorData: { status: 429 } }, 'quota'],
    [
      {
        customErrorData: { status: 429 },
        message: '[429 ] Your prepayment credits are depleted. Please go to AI Studio',
      },
      'billing',
    ],
    [{ message: 'RESOURCE_EXHAUSTED' }, 'quota'],
    [
      {
        code: 'fetch-error',
        customErrorData: { status: 429 },
        message:
          '[429 ] You exceeded your current quota. Quota exceeded for metric: generate_content_free_tier_requests, limit: 20, description: Generate content requests per day limit exceeded on Free Tier.',
      },
      'dailyQuota',
    ],
    [{ customErrorData: { status: 503 } }, 'unavailable'],
    [{ code: 'api-not-enabled' }, 'setup'],
    [
      {
        code: 'fetch-error',
        customErrorData: { status: 404 },
        message: '[404 ] models/x is not found',
      },
      'setup',
    ],
    [{ code: 'fetch-error', customErrorData: { status: 403 } }, 'setup'],
    [
      {
        code: 'fetch-error',
        customErrorData: { status: 400 },
        message: '[400 ] Invalid JSON schema',
      },
      'request',
    ],
    [{ code: 'error', message: 'Error fetching from https://x: Failed to fetch' }, 'network'],
    [new DOMException('x', 'AbortError'), 'cancelled'],
    [new InvalidAiResponse('x'), 'invalid'],
    [{ message: 'Candidate was blocked due to SAFETY' }, 'blocked'],
    [new Error('rara'), 'unknown'],
  ])('clasifica %o como %s', (error, kind) => {
    expect(classifyAiError(error).kind).toBe(kind);
  });

  it('incluye el código y el mensaje del servidor para diagnosticar', () => {
    const error = classifyAiError({
      code: 'fetch-error',
      customErrorData: { status: 400 },
      message: 'Error fetching from https://x: [400 Bad Request] Invalid JSON payload',
    });
    expect(error.message).toContain('(error 400: Invalid JSON payload)');
  });

  it('un fallo de App Check es de configuración y dice el motivo', () => {
    const error = classifyAiError(new AppCheckError('App Check: 403 debug token'));
    expect(error.kind).toBe('setup');
    expect(error.message).toContain('App Check: 403 debug token');
  });

  it('mantiene un RecipeAiError tal cual', () => {
    const error = new RecipeAiError('quota');
    expect(classifyAiError(error)).toBe(error);
  });
});
