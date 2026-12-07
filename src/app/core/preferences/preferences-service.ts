import { DestroyRef, inject, Service, signal } from '@angular/core';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { AuthService } from '../auth/auth-service';
import { FirestoreService } from '../firebase/firestore';
import { fromStored, type Preferences } from './preferences';

/**
 * Preferencias por defecto del usuario, en el campo `preferences` de
 * users/{uid}. Se leen en tiempo real (también sin conexión, desde la caché)
 * y se guardan al momento. Se provee en el armazón (solo existe con sesión).
 */
@Service({ autoProvided: false })
export class PreferencesService {
  private readonly db = inject(FirestoreService).db;
  private readonly uid = inject(AuthService).user()?.uid;
  private readonly currentPrefs = signal<Preferences>(fromStored(undefined));

  readonly preferences = this.currentPrefs.asReadonly();

  constructor() {
    if (!this.uid) return;
    const unsubscribe = onSnapshot(
      this.userDoc(),
      (snapshot) => this.currentPrefs.set(fromStored(snapshot.get('preferences'))),
      (error) => console.error('No se pudieron leer las preferencias', error),
    );
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  async save(preferences: Preferences): Promise<void> {
    this.currentPrefs.set(preferences);
    if (!this.uid) return;
    await setDoc(this.userDoc(), { preferences }, { merge: true });
  }

  private userDoc() {
    return doc(this.db, 'users', this.uid!);
  }
}
