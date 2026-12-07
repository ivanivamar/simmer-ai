import { computed, inject, Service, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { FirebaseServices } from '../firebase/firebase';
import { isOwnerUid } from './owner';

/** Cuenta con sesión iniciada; `undefined` mientras Firebase aún no lo sabe. */
export type SessionUser = Pick<User, 'uid' | 'email' | 'displayName'> | null;

@Service()
export class AuthService {
  private readonly auth = inject(FirebaseServices).auth;
  private readonly currentUser = signal<SessionUser | undefined>(undefined);

  readonly user = this.currentUser.asReadonly();
  readonly isOwner = computed(() => isOwnerUid(this.currentUser()?.uid));
  /** Se resuelve cuando Firebase ha restaurado (o descartado) la sesión guardada. */
  readonly ready: Promise<void>;

  constructor() {
    onAuthStateChanged(this.auth, (user) => this.currentUser.set(user));
    this.ready = this.auth.authStateReady();
  }

  async signInWithGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(this.auth, provider);
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }
}
