import { Service } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { firebaseConfig } from './firebase-config';

/**
 * Punto único de acceso a Firebase. El resto de la app no llama a initializeApp
 * ni a getAuth: inyecta este servicio. Firestore va aparte (firestore.ts) para
 * que su código solo se descargue en las pantallas que lo usan.
 */
@Service()
export class FirebaseServices {
  readonly app = initializeApp(firebaseConfig);
  readonly auth = getAuth(this.app);
}
