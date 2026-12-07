import { inject, Service } from '@angular/core';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { FirebaseServices } from './firebase';

/**
 * Instancia de Firestore con caché persistente, para que recetas, despensa,
 * compra y semana funcionen sin conexión. La caché se comparte entre varias
 * pestañas o ventanas de la app. Solo la importan las pantallas que leen o
 * escriben datos, que se cargan de forma diferida.
 */
@Service()
export class FirestoreService {
  readonly db = initializeFirestore(inject(FirebaseServices).app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
}
