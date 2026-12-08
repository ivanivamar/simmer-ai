import { isDevMode } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import type { AppCheck } from 'firebase/app-check';
import { recaptchaSiteKey } from './firebase-config';

/** Tiempo máximo para conseguir el primer token de App Check. */
const TOKEN_TIMEOUT_MS = 15_000;

let instance: Promise<AppCheck | undefined> | undefined;

/** Error al conseguir el token de App Check, con el motivo para diagnosticar. */
export class AppCheckError extends Error {
  constructor(
    message: string,
    override readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'AppCheckError';
  }
}

/**
 * Activa App Check (una sola vez) y comprueba que consigue un token antes de
 * la primera llamada a la IA, que lo exige. Se carga en diferido para no
 * descargar reCAPTCHA al abrir la app.
 *
 * En desarrollo (ng serve) usa el proveedor de depuración: la primera vez
 * escribe en la consola un token que hay que registrar en Firebase → App Check
 * → Apps → Administrar tokens de depuración.
 */
export async function ensureAppCheck(app: FirebaseApp): Promise<void> {
  instance ??= (async () => {
    if (!recaptchaSiteKey) return undefined;
    if (isDevMode()) {
      (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        true;
    }
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import('firebase/app-check');
    return initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  })().catch((error) => {
    instance = undefined;
    throw error;
  });

  const appCheck = await instance;
  if (!appCheck) return;
  const { getToken } = await import('firebase/app-check');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      getToken(appCheck),
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new AppCheckError(
                'App Check no respondió (¿reCAPTCHA bloqueado o dominio no permitido?)',
              ),
            ),
          TOKEN_TIMEOUT_MS,
        );
      }),
    ]);
  } catch (error) {
    if (error instanceof AppCheckError) throw error;
    const message = (error as { message?: string })?.message ?? String(error);
    throw new AppCheckError(`App Check: ${message.slice(0, 160)}`, error);
  } finally {
    clearTimeout(timer);
  }
}
