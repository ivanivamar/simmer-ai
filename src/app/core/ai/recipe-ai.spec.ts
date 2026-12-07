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
  });

  it('devuelve la respuesta validada', async () => {
    attempt.mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(ai.generateRecipe(call)).resolves.toEqual({
      type: 'recipe',
      recipe: SAMPLE_RECIPE,
    });
  });

  it('reintenta una vez si la respuesta no cumple el esquema', async () => {
    attempt
      .mockRejectedValueOnce(new InvalidAiResponse('x'))
      .mockResolvedValueOnce({ type: 'recipe', recipe: SAMPLE_RECIPE });
    await expect(ai.generateRecipe(call)).resolves.toMatchObject({ type: 'recipe' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('no reintenta más de una vez', async () => {
    attempt.mockRejectedValue(new InvalidAiResponse('x'));
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'invalid' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('no reintenta otros errores', async () => {
    attempt.mockRejectedValue({ customErrorData: { status: 429 } });
    await expect(ai.generateRecipe(call)).rejects.toMatchObject({ kind: 'quota' });
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});

describe('classifyAiError', () => {
  it.each([
    [{ customErrorData: { status: 429 } }, 'quota'],
    [{ message: 'RESOURCE_EXHAUSTED' }, 'quota'],
    [{ customErrorData: { status: 503 } }, 'unavailable'],
    [{ code: 'api-not-enabled' }, 'unavailable'],
    [{ code: 'fetch-error' }, 'network'],
    [new DOMException('x', 'AbortError'), 'cancelled'],
    [new InvalidAiResponse('x'), 'invalid'],
    [{ message: 'Candidate was blocked due to SAFETY' }, 'blocked'],
    [new Error('rara'), 'unknown'],
  ])('clasifica %o como %s', (error, kind) => {
    expect(classifyAiError(error).kind).toBe(kind);
  });

  it('mantiene un RecipeAiError tal cual', () => {
    const error = new RecipeAiError('quota');
    expect(classifyAiError(error)).toBe(error);
  });
});
