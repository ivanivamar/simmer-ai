import { computed, signal } from '@angular/core';
import type { AuthService, SessionUser } from '../app/core/auth/auth-service';

/** Sustituto de AuthService para tests: no toca Firebase. */
export class FakeAuth implements Pick<
  AuthService,
  'user' | 'isOwner' | 'ready' | 'signInWithGoogle' | 'signOut'
> {
  readonly currentUser = signal<SessionUser | undefined>(null);
  readonly owner = signal(false);
  readonly user = this.currentUser.asReadonly();
  readonly isOwner = computed(() => this.owner());
  readonly ready = Promise.resolve();
  signInWithGoogle = vi.fn(async () => undefined);
  signOut = vi.fn(async () => {
    this.currentUser.set(null);
    this.owner.set(false);
  });

  signInAs(uid: string, isOwner: boolean, email = `${uid}@example.com`): void {
    this.currentUser.set({ uid, email, displayName: null });
    this.owner.set(isOwner);
  }
}
