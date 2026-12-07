import { computed, signal } from '@angular/core';
import type { Recipe } from '../app/core/recipes/recipe';
import type { RecipeState, RecipesRepository } from '../app/core/recipes/recipes-repository';
import type { StoredRecipe } from '../app/core/recipes/stored-recipe';

/** Sustituto de RecipesRepository para tests: guarda en memoria. */
export class FakeRecipes implements Pick<
  RecipesRepository,
  'create' | 'watch' | 'watchAll' | 'recentTitles'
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
  recentTitles = vi.fn(async () => this.list().map((r) => r.title));
}
