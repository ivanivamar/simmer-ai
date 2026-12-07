import { isDevMode } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import { recaptchaSiteKey } from './firebase-config';

let ready: Promise<void> | undefined;

/**
 * Activa App Check una sola vez, antes de la primera llamada a la IA (AI Logic
 * lo exige). Se carga en diferido para no descargar reCAPTCHA al abrir la app.
 *
 * En desarrollo (ng serve) usa el proveedor de depuración: la primera vez
 * escribe en la consola un token que hay que registrar en Firebase → App Check
 * → Apps → Administrar tokens de depuración.
 */
export function ensureAppCheck(app: FirebaseApp): Promise<void> {
  ready ??= (async () => {
    if (!recaptchaSiteKey) return;
    if (isDevMode()) {
      (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        true;
    }
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import('firebase/app-check');
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  })().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}
