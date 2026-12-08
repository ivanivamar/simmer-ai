import { Component, computed, inject, signal } from '@angular/core';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { type Category, CATEGORIES, pantrySuggestions } from '../../core/pantry/pantry';
import { ingredientKey } from '../../core/recipes/normalize';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { Chip } from '../../shared/chip/chip';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Icon } from '../../shared/icon/icon';
import { AddField } from './add-field';
import { KitchenHeader } from './kitchen-header';
import { KitchenStore } from './kitchen-store';
import { PantryRow } from './pantry-row';

/** Básicos que se ofrecen con un toque cuando la despensa está vacía. */
const STARTERS = ['Arroz', 'Aceite de oliva', 'Sal', 'Cebolla', 'Ajo', 'Huevos', 'Pasta'];

/** Sección Despensa: lo que hay en casa, por categorías. */
@Component({
  selector: 'app-pantry-page',
  imports: [AddField, Chip, EmptyState, Icon, KitchenHeader, PantryRow],
  templateUrl: './pantry-page.html',
  styleUrl: './pantry-page.sass',
})
export class PantryPage {
  protected readonly kitchen = inject(KitchenStore);
  private readonly recipes = inject(RecipesRepository).watchAll();
  protected readonly desktop = mediaQuery(DESKTOP_QUERY);

  protected readonly categories = CATEGORIES;
  protected readonly starters = STARTERS;
  protected readonly filter = signal<Category | null>(null);

  protected readonly count = computed(() => {
    const n = this.kitchen.pantry()?.length ?? 0;
    return n === 0 ? 'Sin ingredientes' : `${n} ${n === 1 ? 'ingrediente' : 'ingredientes'}`;
  });

  protected readonly shown = computed(() => {
    const filter = this.filter();
    const items = this.kitchen.pantry() ?? [];
    return filter ? items.filter((i) => i.category === filter) : items;
  });

  /** Autocompletado: ingredientes de tus recetas que no tienes. */
  protected readonly suggestions = computed(() =>
    pantrySuggestions(
      (this.recipes() ?? []).flatMap((r) => r.ingredients.map((i) => i.name)),
      this.kitchen.pantry() ?? [],
    ),
  );

  /** Básicos de la lista vacía que aún no se han añadido. */
  protected readonly startersLeft = computed(() =>
    STARTERS.filter((name) => !this.kitchen.inPantry().has(ingredientKey(name))),
  );

  protected add(name: string): void {
    this.kitchen.addToPantry(name);
  }
}
