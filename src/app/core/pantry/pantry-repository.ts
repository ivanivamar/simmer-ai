import { DestroyRef, inject, Service, signal, type Signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  type DocumentData,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AuthService } from '../auth/auth-service';
import { FirestoreService } from '../firebase/firestore';
import { ingredientKey } from '../recipes/normalize';
import {
  type Category,
  CATEGORY_VALUES,
  cleanName,
  type PantryItem,
  type ShoppingItem,
  type ShoppingWrite,
} from './pantry';

const toDate = (value: unknown) => (value instanceof Timestamp ? value.toDate() : null);

function pantryFrom(id: string, data: DocumentData): PantryItem {
  const category = data['category'];
  return {
    id,
    name: data['name'] ?? '',
    nameKey: data['nameKey'] ?? ingredientKey(data['name'] ?? ''),
    category: CATEGORY_VALUES.includes(category) ? category : null,
    createdAt: toDate(data['createdAt']),
  };
}

function shoppingFrom(id: string, data: DocumentData): ShoppingItem {
  return {
    id,
    name: data['name'] ?? '',
    nameKey: data['nameKey'] ?? ingredientKey(data['name'] ?? ''),
    quantity: data['quantity'] ?? null,
    unit: data['unit'] ?? null,
    checked: data['checked'] ?? false,
    sourceRecipeIds: data['sourceRecipeIds'] ?? [],
    createdAt: toDate(data['createdAt']),
  };
}

/** Lo que se añade a la despensa: el nombre y, si se conoce, la categoría. */
export interface NewPantryItem {
  name: string;
  category?: Category | null;
}

/**
 * Despensa y lista de la compra, en users/{uid}/pantry y users/{uid}/shopping.
 * Las escrituras se aplican en local al momento aunque no haya conexión.
 */
@Service({ autoProvided: false })
export class PantryRepository {
  private readonly db = inject(FirestoreService).db;
  private readonly uid = inject(AuthService).user()?.uid ?? '';

  private pantry() {
    return collection(this.db, 'users', this.uid, 'pantry');
  }

  private shopping() {
    return collection(this.db, 'users', this.uid, 'shopping');
  }

  /** La despensa en tiempo real, por orden alfabético; null mientras carga. */
  watchPantry(destroyRef = inject(DestroyRef)): Signal<PantryItem[] | null> {
    const items = signal<PantryItem[] | null>(null);
    const unsubscribe = onSnapshot(
      query(this.pantry(), orderBy('nameKey')),
      (snapshot) => items.set(snapshot.docs.map((d) => pantryFrom(d.id, d.data()))),
      () => items.set([]),
    );
    destroyRef.onDestroy(unsubscribe);
    return items.asReadonly();
  }

  /** La compra en tiempo real, en el orden en que se añadió; null mientras carga. */
  watchShopping(destroyRef = inject(DestroyRef)): Signal<ShoppingItem[] | null> {
    const items = signal<ShoppingItem[] | null>(null);
    const unsubscribe = onSnapshot(
      query(this.shopping(), orderBy('createdAt')),
      (snapshot) => items.set(snapshot.docs.map((d) => shoppingFrom(d.id, d.data()))),
      () => items.set([]),
    );
    destroyRef.onDestroy(unsubscribe);
    return items.asReadonly();
  }

  async addToPantry(items: NewPantryItem[]): Promise<void> {
    const batch = writeBatch(this.db);
    for (const item of items) {
      batch.set(doc(this.pantry()), {
        name: cleanName(item.name),
        nameKey: ingredientKey(item.name),
        category: item.category ?? null,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  async removeFromPantry(id: string): Promise<void> {
    await deleteDoc(doc(this.pantry(), id));
  }

  /** Guarda las categorías que ha asignado la IA. */
  async setCategories(categories: Map<string, Category>): Promise<void> {
    const batch = writeBatch(this.db);
    for (const [id, category] of categories) batch.update(doc(this.pantry(), id), { category });
    await batch.commit();
  }

  async writeShopping(write: ShoppingWrite): Promise<void> {
    if (write.kind === 'create') {
      await addDoc(this.shopping(), { ...write.item, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(this.shopping(), write.id), write.patch);
    }
  }

  async setChecked(id: string, checked: boolean): Promise<void> {
    await updateDoc(doc(this.shopping(), id), { checked });
  }

  async removeFromShopping(id: string): Promise<void> {
    await deleteDoc(doc(this.shopping(), id));
  }

  /**
   * Pasa a la despensa lo que está en el carro, de una vez: lo añade (si no
   * estaba ya) y lo quita de la lista.
   */
  async stash(bought: ShoppingItem[], pantry: PantryItem[]): Promise<void> {
    const have = new Set(pantry.map((item) => item.nameKey));
    const batch = writeBatch(this.db);
    for (const item of bought) {
      if (!have.has(item.nameKey)) {
        have.add(item.nameKey);
        batch.set(doc(this.pantry()), {
          name: item.name,
          nameKey: item.nameKey,
          category: null,
          createdAt: serverTimestamp(),
        });
      }
      batch.delete(doc(this.shopping(), item.id));
    }
    await batch.commit();
  }
}
