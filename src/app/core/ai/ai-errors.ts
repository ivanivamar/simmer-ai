import { AppCheckError } from '../firebase/app-check';
import { InvalidAiResponse } from './parse-response';

export type AiErrorKind =
  | 'quota'
  | 'dailyQuota'
  | 'network'
  | 'invalid'
  | 'blocked'
  | 'unavailable'
  | 'overloaded'
  | 'billing'
  | 'setup'
  | 'request'
  | 'cancelled'
  | 'unknown';

/** Error de la IA ya clasificado, con un mensaje para el usuario. */
export class RecipeAiError extends Error {
  constructor(
    readonly kind: AiErrorKind,
    override readonly cause?: unknown,
    /** Detalle técnico (código HTTP y mensaje del servidor) para diagnosticar. */
    readonly detail?: string,
  ) {
    super(detail ? `${AI_ERROR_MESSAGES[kind]} (${detail})` : AI_ERROR_MESSAGES[kind]);
    this.name = 'RecipeAiError';
  }
}

export const AI_ERROR_MESSAGES: Record<AiErrorKind, string> = {
  quota: 'Simmer ha llegado a su límite de peticiones por ahora. Prueba dentro de un rato.',
  dailyQuota: 'Simmer ha gastado las peticiones de hoy. Vuelve a probar mañana.',
  network: 'No hay conexión. Comprueba la red y vuelve a intentarlo.',
  invalid: 'Simmer se ha liado con la receta. Vuelve a intentarlo.',
  blocked: 'Simmer no puede ayudar con esa petición. Prueba a pedirlo de otra forma.',
  unavailable: 'Simmer no está disponible ahora mismo. Vuelve a intentarlo en un momento.',
  billing:
    'Se han acabado los créditos de Gemini del proyecto. Revisa la facturación en AI Studio.',
  overloaded: 'Gemini está saturado ahora mismo. Vuelve a intentarlo en un par de minutos.',
  setup: 'Simmer no está bien configurado (AI Logic, App Check o el modelo).',
  request: 'La petición a Simmer no es válida. Es un fallo de la app, no tuyo.',
  cancelled: 'Has detenido la receta.',
  unknown: 'No se pudo generar la receta. Vuelve a intentarlo.',
};

/** Traduce cualquier error de la llamada a la IA a un RecipeAiError. */
export function classifyAiError(error: unknown): RecipeAiError {
  if (error instanceof RecipeAiError) return error;
  if (error instanceof InvalidAiResponse) return new RecipeAiError('invalid', error);
  if (error instanceof AppCheckError) return new RecipeAiError('setup', error, error.message);
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new RecipeAiError('cancelled', error);
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new RecipeAiError('network', error);
  }

  const e = error as { code?: string; message?: string; customErrorData?: { status?: number } };
  const status = e?.customErrorData?.status;
  const message = e?.message ?? '';
  const lower = message.toLowerCase();
  // El SDK incluye el mensaje del servidor tras «[código estado]».
  const serverMessage = message.replace(/^.*?\]\s*/, '').slice(0, 160);
  const detail = status ? `error ${status}: ${serverMessage}` : undefined;

  // Saturación de Gemini (no es tu cuota): llega como 429 o 503 con este motivo.
  if (lower.includes('overloaded')) return new RecipeAiError('overloaded', error);
  // Facturación del proyecto en AI Studio (créditos de prepago agotados): no es pasajero.
  if (lower.includes('prepayment') || lower.includes('credits are depleted')) {
    return new RecipeAiError('billing', error);
  }
  if (status === 429 || lower.includes('resource_exhausted')) {
    // El límite diario (por ejemplo, el del plan gratuito) no se recupera en un rato.
    const daily = lower.includes('per day') || lower.includes('perday');
    return new RecipeAiError(daily ? 'dailyQuota' : 'quota', error);
  }
  if (e?.code === 'api-not-enabled')
    return new RecipeAiError('setup', error, 'AI Logic sin activar');
  if (status === 401 || status === 403 || status === 404) {
    return new RecipeAiError('setup', error, detail);
  }
  if (status === 400) return new RecipeAiError('request', error, detail);
  if (status !== undefined && status >= 500) return new RecipeAiError('unavailable', error);
  if (lower.includes('blocked') || lower.includes('safety')) {
    return new RecipeAiError('blocked', error);
  }
  // Sin respuesta del servidor: la petición no llegó (red caída o bloqueada).
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    error instanceof TypeError
  ) {
    return new RecipeAiError('network', error);
  }
  if (e?.code === 'parse-failed') return new RecipeAiError('invalid', error);
  return new RecipeAiError('unknown', error, message ? message.slice(0, 160) : undefined);
}
