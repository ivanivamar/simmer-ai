import { computed, signal } from '@angular/core';
import { type Recipe, recipeOf } from '../app/core/recipes/recipe';
import type {
  RecipePatch,
  RecipeState,
  RecipesRepository,
} from '../app/core/recipes/recipes-repository';
import type { StoredRecipe } from '../app/core/recipes/stored-recipe';

/** Sustituto de RecipesRepository para tests: guarda en memoria. */
export class FakeRecipes implements Pick<
  RecipesRepository,
  | 'create'
  | 'watch'
  | 'watchAll'
  | 'update'
  | 'remove'
  | 'history'
  | 'applyChange'
  | 'undoChange'
  | 'clearChange'
> {
  readonly list = signal<StoredRecipe[]>([]);
  create = vi.fn(async (recipe: Recipe, prompt: string) => {
    const id = `r${this.list().length + 1}`;
    this.list.update((l) => [
      {
        ...recipe,
        id,
        prompt,
        paramsUsed: {},
        searchText: '',
        rating: 0 as const,
        favorite: false,
        cookedAt: [],
        lastChange: null,
        createdAt: null,
        updatedAt: null,
      },
      ...l,
    ]);
    return id;
  });
  watch(id: string) {
    return computed<RecipeState>(() => {
      const recipe = this.list().find((r) => r.id === id);
      return recipe ? { status: 'ready', recipe } : { status: 'missing' };
    });
  }
  watchAll() {
    return this.list.asReadonly();
  }
  update = vi.fn(async (id: string, patch: RecipePatch) => {
    this.list.update((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  });
  applyChange = vi.fn(async (id: string, previous: Recipe, next: Recipe, request: string) => {
    this.list.update((l) =>
      l.map((r) =>
        r.id === id
          ? {
              ...r,
              ...recipeOf(next),
              lastChange: { request, at: null, previous: recipeOf(previous) },
            }
          : r,
      ),
    );
  });
  undoChange = vi.fn(async (id: string, previous: Recipe) => {
    this.list.update((l) =>
      l.map((r) => (r.id === id ? { ...r, ...recipeOf(previous), lastChange: null } : r)),
    );
  });
  clearChange = vi.fn(async (id: string) => {
    this.list.update((l) => l.map((r) => (r.id === id ? { ...r, lastChange: null } : r)));
  });
  remove = vi.fn(async (id: string) => {
    this.list.update((l) => l.filter((r) => r.id !== id));
  });
  history = vi.fn(async () => ({
    recentTitles: this.list().map((r) => r.title),
    likedTitles: this.list()
      .filter((r) => r.favorite || r.rating === 1)
      .map((r) => r.title),
    dislikedTitles: this.list()
      .filter((r) => r.rating === -1)
      .map((r) => r.title),
  }));
}
