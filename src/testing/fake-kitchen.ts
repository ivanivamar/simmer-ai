import { computed, signal } from '@angular/core';
import type { PantryItem, ShoppingItem } from '../app/core/pantry/pantry';
import type { KitchenStore } from '../app/features/pantry/kitchen-store';

/** Sustituto de KitchenStore para tests de otras pantallas: listas en memoria. */
export class FakeKitchen implements Pick<
  KitchenStore,
  | 'pantry'
  | 'shopping'
  | 'inPantry'
  | 'inShopping'
  | 'pendingCount'
  | 'pantryNames'
  | 'addToShopping'
> {
  readonly pantryList = signal<PantryItem[]>([]);
  readonly shoppingList = signal<ShoppingItem[]>([]);
  readonly pantry = this.pantryList.asReadonly();
  readonly shopping = this.shoppingList.asReadonly();
  readonly inPantry = computed(() => new Set(this.pantryList().map((i) => i.nameKey)));
  readonly inShopping = computed(() => new Set(this.shoppingList().map((i) => i.nameKey)));
  readonly pendingCount = computed(() => this.shoppingList().length);
  readonly pantryNames = computed(() => this.pantryList().map((i) => i.name));
  addToShopping = vi.fn(() => true);
}
