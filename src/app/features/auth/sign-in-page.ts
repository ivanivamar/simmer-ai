import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { AuthService } from '../../core/auth/auth-service';
import { OWNER_UID, OWNER_UID_PLACEHOLDER } from '../../core/auth/owner';

/** Errores de la ventana de Google que no merecen aviso: el usuario la ha cerrado. */
const IGNORED_ERRORS = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

export function signInErrorMessage(error: unknown): string | null {
  const code = error instanceof FirebaseError ? error.code : '';
  if (IGNORED_ERRORS.has(code)) return null;
  if (code === 'auth/popup-blocked') {
    return 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes para Simmer AI y vuelve a intentarlo.';
  }
  if (code === 'auth/network-request-failed') {
    return 'No hay conexión. Comprueba la red y vuelve a intentarlo.';
  }
  return 'No se ha podido iniciar sesión. Vuelve a intentarlo.';
}

@Component({
  selector: 'app-sign-in-page',
  templateUrl: './sign-in-page.html',
  styleUrl: './sign-in-page.sass',
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Hay sesión, pero de una cuenta que no es la del propietario. */
  protected readonly blockedUser = computed(() => {
    const user = this.auth.user();
    return user && !this.auth.isOwner() ? user : null;
  });
  protected readonly ownerPending = OWNER_UID === OWNER_UID_PLACEHOLDER;

  constructor() {
    effect(() => {
      if (this.auth.isOwner()) void this.router.navigateByUrl('/recetas');
    });
  }

  protected async signIn(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      if (this.blockedUser()) await this.auth.signOut();
      await this.auth.signInWithGoogle();
    } catch (error) {
      this.error.set(signInErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected signOut(): Promise<void> {
    return this.auth.signOut();
  }
}
