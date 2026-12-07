import { computed, signal } from '@angular/core';
import type { AuthService } from '../../core/auth/auth-service';

/**
 * Sesión ficticia para las rutas de desarrollo. Sin UID, las preferencias se
 * quedan en memoria y no se lee ni escribe nada en Firestore.
 */
export function devAuth(): Pick<
  AuthService,
  'user' | 'isOwner' | 'ready' | 'signInWithGoogle' | 'signOut'
> {
  const user = signal({ uid: '', email: 'prueba@example.com', displayName: 'Iván Prueba' });
  return {
    user: user.asReadonly(),
    isOwner: computed(() => true),
    ready: Promise.resolve(),
    signInWithGoogle: async () => undefined,
    signOut: async () => undefined,
  };
}
