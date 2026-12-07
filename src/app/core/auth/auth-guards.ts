import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

// inject() solo funciona antes del primer await, así que todo se inyecta arriba.

/** Solo deja pasar al propietario; cualquier otro va a la pantalla de entrada. */
export const ownerGuard: CanMatchFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  return auth.isOwner() || router.parseUrl('/entrar');
};

/** Si el propietario ya ha entrado, la pantalla de entrada lleva al inicio. */
export const signedOutGuard: CanMatchFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  return !auth.isOwner() || router.parseUrl('/recetas');
};
