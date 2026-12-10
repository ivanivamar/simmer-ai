import { effect, inject, Service, signal, type Signal, untracked } from '@angular/core';
import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { AuthService } from '../auth/auth-service';
import { FirestoreService } from '../firebase/firestore';
import { planFrom, recipeIdOf, type Slot, type WeekPlan } from './plan';

/**
 * Planes semanales, en users/{uid}/plans/{weekId} (un documento por semana).
 * Como en el resto, las escrituras se aplican en local al momento aunque no
 * haya conexión.
 */
@Service({ autoProvided: false })
export class PlansRepository {
  private readonly db = inject(FirestoreService).db;
  private readonly uid = inject(AuthService).user()?.uid ?? '';

  private plans() {
    return collection(this.db, 'users', this.uid, 'plans');
  }

  /**
   * Sigue en tiempo real la semana que diga `weekId` y cambia de documento
   * cuando cambia. null mientras carga. Debe llamarse en un contexto de inyección.
   */
  watchWeek(weekId: Signal<string>): Signal<WeekPlan | null> {
    const plan = signal<WeekPlan | null>(null);
    effect((onCleanup) => {
      const id = weekId();
      untracked(() => plan.set(null));
      const unsubscribe = onSnapshot(
        doc(this.plans(), id),
        (snapshot) => plan.set(planFrom(id, snapshot.data())),
        () => plan.set(planFrom(id, undefined)),
      );
      onCleanup(unsubscribe);
    });
    return plan.asReadonly();
  }

  /** Pone, cambia o vacía (null) varios huecos de una semana a la vez. */
  async setSlots(weekId: string, slots: Record<string, Slot | null>): Promise<void> {
    const update = Object.fromEntries(
      Object.entries(slots).map(([key, slot]) => [key, slot ?? deleteField()]),
    );
    await setDoc(
      doc(this.plans(), weekId),
      { slots: update, updatedAt: serverTimestamp() },
      { merge: true },
    );
  }

  /** Quita una receta borrada de todas las semanas en las que estaba. */
  async removeRecipe(recipeId: string): Promise<void> {
    const snapshot = await getDocs(this.plans());
    const batch = writeBatch(this.db);
    let changed = false;
    for (const d of snapshot.docs) {
      const plan = planFrom(d.id, d.data());
      const keys = Object.entries(plan.slots)
        .filter(([, slot]) => recipeIdOf(slot) === recipeId)
        .map(([key]) => key);
      if (keys.length === 0) continue;
      changed = true;
      batch.set(
        d.ref,
        { slots: Object.fromEntries(keys.map((key) => [key, deleteField()])) },
        { merge: true },
      );
    }
    if (changed) await batch.commit();
  }
}
