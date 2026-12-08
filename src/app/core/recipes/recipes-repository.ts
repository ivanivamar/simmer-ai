import { DestroyRef, inject, Service, signal, type Signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Query,
} from 'firebase/firestore';
import type { RequestOptions } from '../ai/prompt';
import { AuthService } from '../auth/auth-service';
import { FirestoreService } from '../firebase/firestore';
import { searchTextOf } from './normalize';
import { type Recipe, recipeOf } from './recipe';
import type { RecipeChange, StoredRecipe } from './stored-recipe';

/** Lo que se puede cambiar de una receta guardada desde su página. */
export type RecipePatch = Partial<Pick<StoredRecipe, 'favorite' | 'rating'>>;

/** Lo que la IA sabe de las recetas pasadas, para variar y acertar con los gustos. */
export interface RecipeHistory {
  recentTitles: string[];
  likedTitles: string[];
  dislikedTitles: string[];
}

/** Estado de una receta que se lee en tiempo real. */
export type RecipeState =
  | { status: 'loading' }
  | { status: 'ready'; recipe: StoredRecipe }
  | { status: 'missing' }
  | { status: 'error' };

const toDate = (value: unknown) => (value instanceof Timestamp ? value.toDate() : null);

function changeOf(value: unknown): RecipeChange | null {
  if (!value || typeof value !== 'object') return null;
  const change = value as DocumentData;
  if (!change['previous']) return null;
  return {
    request: change['request'] ?? '',
    at: toDate(change['at']),
    previous: change['previous'] as Recipe,
  };
}

/** Campos que cambian con el contenido de la receta. */
const contentFields = (recipe: Recipe) => ({
  ...recipeOf(recipe),
  searchText: searchTextOf(recipe),
});

export function fromFirestore(id: string, data: DocumentData): StoredRecipe {
  return {
    ...(data as Recipe),
    id,
    prompt: data['prompt'] ?? '',
    paramsUsed: data['paramsUsed'] ?? {},
    searchText: data['searchText'] ?? '',
    rating: data['rating'] ?? 0,
    favorite: data['favorite'] ?? false,
    cookedAt: (data['cookedAt'] ?? []).map(toDate).filter(Boolean),
    lastChange: changeOf(data['lastChange']),
    createdAt: toDate(data['createdAt']),
    updatedAt: toDate(data['updatedAt']),
  };
}

/** Lectura y escritura de las recetas guardadas, en users/{uid}/recipes. */
@Service({ autoProvided: false })
export class RecipesRepository {
  private readonly db = inject(FirestoreService).db;
  private readonly uid = inject(AuthService).user()?.uid ?? '';

  private recipes() {
    return collection(this.db, 'users', this.uid, 'recipes');
  }

  /** Guarda una receta recién generada y devuelve su id. */
  async create(recipe: Recipe, prompt: string, paramsUsed: RequestOptions): Promise<string> {
    // Firestore no admite undefined: se quitan las opciones no elegidas.
    const params = Object.fromEntries(
      Object.entries(paramsUsed).filter(([, v]) => v !== undefined),
    );
    const ref = await addDoc(this.recipes(), {
      ...recipe,
      prompt,
      paramsUsed: params,
      searchText: searchTextOf(recipe),
      rating: 0,
      favorite: false,
      cookedAt: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  }

  /** Sigue una receta en tiempo real mientras viva el contexto de inyección. */
  watch(id: string, destroyRef = inject(DestroyRef)): Signal<RecipeState> {
    const state = signal<RecipeState>({ status: 'loading' });
    const unsubscribe = onSnapshot(
      doc(this.recipes(), id),
      (snapshot) =>
        state.set(
          snapshot.exists()
            ? { status: 'ready', recipe: fromFirestore(snapshot.id, snapshot.data()) }
            : { status: 'missing' },
        ),
      () => state.set({ status: 'error' }),
    );
    destroyRef.onDestroy(unsubscribe);
    return state.asReadonly();
  }

  /** Todas las recetas, de la más reciente a la más antigua, en tiempo real. */
  watchAll(destroyRef = inject(DestroyRef)): Signal<StoredRecipe[] | null> {
    const recipes = signal<StoredRecipe[] | null>(null);
    const unsubscribe = onSnapshot(
      query(this.recipes(), orderBy('createdAt', 'desc')),
      (snapshot) => recipes.set(snapshot.docs.map((d) => fromFirestore(d.id, d.data()))),
      () => recipes.set([]),
    );
    destroyRef.onDestroy(unsubscribe);
    return recipes.asReadonly();
  }

  /** Cambia la favorita o la valoración de una receta. */
  async update(id: string, patch: RecipePatch): Promise<void> {
    await updateDoc(doc(this.recipes(), id), { ...patch, updatedAt: serverTimestamp() });
  }

  /**
   * Sustituye la receta por la versión que ha escrito Simmer y guarda la
   * anterior en `lastChange` para poder deshacer. Si ya había un cambio,
   * lo sustituye: solo se conserva un nivel.
   */
  async applyChange(id: string, previous: Recipe, next: Recipe, request: string): Promise<void> {
    await updateDoc(doc(this.recipes(), id), {
      ...contentFields(next),
      lastChange: { request, at: serverTimestamp(), previous: recipeOf(previous) },
      updatedAt: serverTimestamp(),
    });
  }

  /** Vuelve a la versión anterior al último cambio, tal como estaba. */
  async undoChange(id: string, previous: Recipe): Promise<void> {
    await updateDoc(doc(this.recipes(), id), {
      ...contentFields(previous),
      lastChange: deleteField(),
      updatedAt: serverTimestamp(),
    });
  }

  /** Da el último cambio por bueno: quita las marcas y ya no se puede deshacer. */
  async clearChange(id: string): Promise<void> {
    await updateDoc(doc(this.recipes(), id), {
      lastChange: deleteField(),
      updatedAt: serverTimestamp(),
    });
  }

  /** Borra una receta para siempre. */
  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.recipes(), id));
  }

  /**
   * Títulos recientes, los que gustaron (favoritas o con pulgar arriba) y los
   * que no. Consultas de un solo campo, que no necesitan índices compuestos.
   */
  async history(count = 15): Promise<RecipeHistory> {
    const recipes = this.recipes();
    const [recent, favorites, liked, disliked] = await Promise.all([
      this.titles(query(recipes, orderBy('createdAt', 'desc'), limit(count))),
      this.titles(query(recipes, where('favorite', '==', true), limit(count))),
      this.titles(query(recipes, where('rating', '==', 1), limit(count))),
      this.titles(query(recipes, where('rating', '==', -1), limit(count))),
    ]);
    return {
      recentTitles: recent,
      likedTitles: [...new Set([...favorites, ...liked])],
      dislikedTitles: disliked,
    };
  }

  private async titles(q: Query): Promise<string[]> {
    try {
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => d.get('title') as string).filter(Boolean);
    } catch {
      return [];
    }
  }
}
