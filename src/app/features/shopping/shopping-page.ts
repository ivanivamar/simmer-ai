import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import { pantrySuggestions, type ShoppingItem } from '../../core/pantry/pantry';
import { ingredientKey } from '../../core/recipes/normalize';
import { formatQuantity } from '../../core/recipes/quantities';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Icon } from '../../shared/icon/icon';
import { AddField } from '../pantry/add-field';
import { KitchenHeader } from '../pantry/kitchen-header';
import { KitchenStore } from '../pantry/kitchen-store';

interface Row {
  item: ShoppingItem;
  amount: string;
  source: string;
}

/** Sección Compra: lo que falta, lo que ya está en el carro y el paso a la despensa. */
@Component({
  selector: 'app-shopping-page',
  imports: [AddField, EmptyState, Icon, KitchenHeader, NgTemplateOutlet, RouterLink],
  templateUrl: './shopping-page.html',
  styleUrl: './shopping-page.sass',
})
export class ShoppingPage {
  protected readonly kitchen = inject(KitchenStore);
  protected readonly base = inject(AREA_BASE);
  private readonly recipes = inject(RecipesRepository).watchAll();

  private readonly titles = computed(
    () => new Map((this.recipes() ?? []).map((r) => [r.id, r.title])),
  );

  private readonly rows = computed<Row[]>(() =>
    (this.kitchen.shopping() ?? []).map((item) => ({
      item,
      amount: item.quantity === null ? '' : formatQuantity(item.quantity, item.unit),
      source: this.sourceOf(item),
    })),
  );
  protected readonly pending = computed(() => this.rows().filter((r) => !r.item.checked));
  protected readonly cart = computed(() => this.rows().filter((r) => r.item.checked));

  protected readonly count = computed(() => {
    const n = this.pending().length;
    return n === 0 ? 'Nada por comprar' : `${n} por comprar`;
  });

  /** Autocompletado: ingredientes de tus recetas que no están ya en la lista. */
  protected readonly suggestions = computed(() =>
    pantrySuggestions(
      (this.recipes() ?? []).flatMap((r) => r.ingredients.map((i) => i.name)),
      [],
    ).filter((name) => !this.kitchen.inShopping().has(ingredientKey(name))),
  );

  protected add(name: string): void {
    this.kitchen.addToShopping({ name, quantity: null, unit: null });
  }

  private sourceOf(item: ShoppingItem): string {
    const names = item.sourceRecipeIds
      .map((id) => this.titles().get(id))
      .filter((t): t is string => !!t);
    if (names.length === 0) return '';
    return names.length === 1 ? names[0] : `${names[0]} y ${names.length - 1} más`;
  }
}
