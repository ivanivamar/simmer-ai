import { computed, signal } from '@angular/core';
import {
  type Category,
  cleanName,
  type PantryItem,
  type ShoppingItem,
  type ShoppingWrite,
} from '../app/core/pantry/pantry';
import type { NewPantryItem, PantryRepository } from '../app/core/pantry/pantry-repository';
import { ingredientKey } from '../app/core/recipes/normalize';

type Repo = Pick<
  PantryRepository,
  | 'watchPantry'
  | 'watchShopping'
  | 'addToPantry'
  | 'removeFromPantry'
  | 'setCategories'
  | 'writeShopping'
  | 'setChecked'
  | 'removeFromShopping'
  | 'stash'
>;

/** Sustituto de PantryRepository para tests: despensa y compra en memoria. */
export class FakePantry implements Repo {
  readonly pantry = signal<PantryItem[]>([]);
  readonly shopping = signal<ShoppingItem[]>([]);
  private created = 0;

  watchPantry() {
    return computed(() => [...this.pantry()].sort((a, b) => a.nameKey.localeCompare(b.nameKey)));
  }

  watchShopping() {
    return this.shopping.asReadonly();
  }

  async addToPantry(items: NewPantryItem[]) {
    this.pantry.update((l) => [
      ...l,
      ...items.map((item) => ({
        id: `p${++this.created}`,
        name: cleanName(item.name),
        nameKey: ingredientKey(item.name),
        category: item.category ?? null,
        createdAt: null,
      })),
    ]);
  }

  async removeFromPantry(id: string) {
    this.pantry.update((l) => l.filter((i) => i.id !== id));
  }

  async setCategories(categories: Map<string, Category>) {
    this.pantry.update((l) =>
      l.map((i) => ({ ...i, category: categories.get(i.id) ?? i.category })),
    );
  }

  async writeShopping(write: ShoppingWrite) {
    if (write.kind === 'create') {
      const item = { ...write.item, id: `s${++this.created}`, createdAt: null };
      this.shopping.update((l) => [...l, item]);
    } else {
      this.shopping.update((l) => l.map((i) => (i.id === write.id ? { ...i, ...write.patch } : i)));
    }
  }

  async setChecked(id: string, checked: boolean) {
    this.shopping.update((l) => l.map((i) => (i.id === id ? { ...i, checked } : i)));
  }

  async removeFromShopping(id: string) {
    this.shopping.update((l) => l.filter((i) => i.id !== id));
  }

  async stash(bought: ShoppingItem[], pantry: PantryItem[]) {
    const have = new Set(pantry.map((i) => i.nameKey));
    await this.addToPantry(
      bought.filter((i) => !have.has(i.nameKey)).map((i) => ({ name: i.name })),
    );
    const ids = new Set(bought.map((i) => i.id));
    this.shopping.update((l) => l.filter((i) => !ids.has(i.id)));
  }
}
