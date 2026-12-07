import { InvalidAiResponse } from './parse-response';

export type AiErrorKind =
  'quota' | 'network' | 'invalid' | 'blocked' | 'unavailable' | 'cancelled' | 'unknown';

/** Error de la IA ya clasificado, con un mensaje para el usuario. */
export class RecipeAiError extends Error {
  constructor(
    readonly kind: AiErrorKind,
    override readonly cause?: unknown,
  ) {
    super(AI_ERROR_MESSAGES[kind]);
    this.name = 'RecipeAiError';
  }
}

export const AI_ERROR_MESSAGES: Record<AiErrorKind, string> = {
  quota: 'Simmer ha llegado a su límite de peticiones por ahora. Prueba dentro de un rato.',
  network: 'No hay conexión. Comprueba la red y vuelve a intentarlo.',
  invalid: 'Simmer se ha liado con la receta. Vuelve a intentarlo.',
  blocked: 'Simmer no puede ayudar con esa petición. Prueba a pedirlo de otra forma.',
  unavailable: 'Simmer no está disponible ahora mismo. Vuelve a intentarlo en un momento.',
  cancelled: 'Has detenido la receta.',
  unknown: 'No se pudo generar la receta. Vuelve a intentarlo.',
};

/** Traduce cualquier error de la llamada a la IA a un RecipeAiError. */
export function classifyAiError(error: unknown): RecipeAiError {
  if (error instanceof RecipeAiError) return error;
  if (error instanceof InvalidAiResponse) return new RecipeAiError('invalid', error);
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new RecipeAiError('cancelled', error);
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new RecipeAiError('network', error);
  }

  const e = error as { code?: string; message?: string; customErrorData?: { status?: number } };
  const status = e?.customErrorData?.status;
  const message = (e?.message ?? '').toLowerCase();
  if (status === 429 || message.includes('quota') || message.includes('resource_exhausted')) {
    return new RecipeAiError('quota', error);
  }
  if (status === 503 || status === 500 || e?.code === 'api-not-enabled') {
    return new RecipeAiError('unavailable', error);
  }
  if (message.includes('blocked') || message.includes('safety')) {
    return new RecipeAiError('blocked', error);
  }
  if (e?.code === 'fetch-error' || error instanceof TypeError) {
    return new RecipeAiError('network', error);
  }
  if (e?.code === 'parse-failed') return new RecipeAiError('invalid', error);
  return new RecipeAiError('unknown', error);
}
