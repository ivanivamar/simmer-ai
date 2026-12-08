import {
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { formatQuantity, scaleQuantity } from '../../core/recipes/quantities';
import { hasIngredient } from '../../core/pantry/pantry';
import { ingredientKey } from '../../core/recipes/normalize';
import {
  DIFFICULTY_LABEL,
  type Ingredient,
  type Recipe,
  totalMinutes,
} from '../../core/recipes/recipe';
import { diffRecipes } from '../../core/recipes/recipe-diff';
import { Icon } from '../../shared/icon/icon';

const MIN_SERVINGS = 1;
const MAX_SERVINGS = 12;
/** Con más ingredientes que esto, la lista se pliega y enseña los primeros. */
const FOLD_AFTER = 5;
const FOLDED_COUNT = 4;

export type Rating = -1 | 0 | 1;

/** Marca de un ingrediente tras un cambio de Simmer. */
export type IngredientMark = 'removed' | 'new' | 'changed' | null;

/** Si hay que comprar un ingrediente: falta, ya está en la lista o se tiene. */
export type Stock = 'buy' | 'listed' | 'have' | null;

/**
 * Contenido del panel de una receta: imagen, ingredientes y pasos. Con
 * `previous`, marca lo que cambió respecto a esa versión. Lo que se proyecta
 * con [after-image] va entre la imagen y el título.
 */
@Component({
  selector: 'app-recipe-view',
  imports: [Icon],
  templateUrl: './recipe-view.html',
  styleUrl: './recipe-view.sass',
})
export class RecipeView {
  readonly recipe = input.required<Recipe>();
  /** Valoración de una receta guardada; null la oculta. */
  readonly rating = input<Rating | null>(null);
  readonly rate = output<Rating>();
  /** Versión anterior al último cambio, para marcar las diferencias. */
  readonly previous = input<Recipe | null>(null);
  /** Claves de lo que hay en la despensa; null no marca nada que comprar. */
  readonly inPantry = input<Set<string> | null>(null);
  /** Claves de lo que ya está en la lista de la compra. */
  readonly inShopping = input<Set<string>>(new Set());
  /** «+ Comprar»: el ingrediente con la cantidad de las raciones elegidas. */
  readonly buy = output<Ingredient>();

  private readonly diff = computed(() => {
    const previous = this.previous();
    return previous ? diffRecipes(previous, this.recipe()) : null;
  });
  protected readonly changedSteps = computed(() => this.diff()?.changedSteps ?? []);

  /** Raciones elegidas en pantalla; no cambian la receta guardada. */
  private readonly chosenServings = signal<number | null>(null);
  protected readonly servings = computed(() => this.chosenServings() ?? this.recipe().servings);
  protected readonly minServings = MIN_SERVINGS;
  protected readonly maxServings = MAX_SERVINGS;

  protected readonly meta = computed(() => {
    const r = this.recipe();
    return [r.cuisine, `${totalMinutes(r)} min`, DIFFICULTY_LABEL[r.difficulty]].join(' · ');
  });

  /** Filas de la lista: los ingredientes y, tras un cambio, también los quitados. */
  protected readonly ingredients = computed(() => {
    const r = this.recipe();
    const amount = (quantity: number | null, unit: Recipe['ingredients'][number]['unit']) =>
      formatQuantity(scaleQuantity(quantity, r.servings, this.servings()), unit);
    const rows =
      this.diff()?.ingredients ??
      r.ingredients.map((ingredient) => ({ kind: 'same' as const, ingredient }));
    const pantry = this.inPantry();
    const shopping = this.inShopping();
    const stock = (ingredient: Ingredient): Stock => {
      if (!pantry) return null;
      const key = ingredientKey(ingredient.name);
      return hasIngredient(pantry, key) ? 'have' : shopping.has(key) ? 'listed' : 'buy';
    };
    return rows.map((row) => ({
      ingredient: row.ingredient,
      stock: row.kind === 'removed' ? null : stock(row.ingredient),
      name: row.ingredient.name,
      amount: amount(row.ingredient.quantity, row.ingredient.unit),
      mark: (row.kind === 'same' ? null : row.kind) as IngredientMark,
      before: row.kind === 'changed' ? amount(row.before.quantity, row.before.unit) : null,
    }));
  });
  /** Ingredientes de la receta, sin contar los quitados. */
  protected readonly ingredientCount = computed(() => this.recipe().ingredients.length);

  /** Lista de ingredientes desplegada en el sitio (pregunta abierta 5). */
  protected readonly expanded = signal(false);
  protected readonly foldable = computed(() => this.ingredients().length > FOLD_AFTER);
  protected readonly visibleIngredients = computed(() =>
    this.foldable() && !this.expanded()
      ? this.ingredients().slice(0, FOLDED_COUNT)
      : this.ingredients(),
  );

  protected readonly currentStep = signal(0);
  private readonly cards = viewChildren<ElementRef<HTMLElement>>('card');

  protected buyIngredient(ingredient: Ingredient): void {
    const r = this.recipe();
    this.buy.emit({
      ...ingredient,
      quantity: scaleQuantity(ingredient.quantity, r.servings, this.servings()),
    });
  }

  protected changeServings(delta: number): void {
    this.chosenServings.set(
      Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, this.servings() + delta)),
    );
  }

  /** Pulsar la valoración elegida la quita. */
  protected toggleRating(value: Rating): void {
    this.rate.emit(this.rating() === value ? 0 : value);
  }

  protected goToStep(index: number): void {
    this.currentStep.set(index);
    this.cards()[index]?.nativeElement.scrollIntoView?.({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'start',
    });
  }

  /** Marca el paso visible al desplazar las tarjetas con el dedo. */
  protected onScroll(track: HTMLElement): void {
    const width = this.cards()[0]?.nativeElement.offsetWidth ?? 1;
    this.currentStep.set(Math.round(track.scrollLeft / (width + 10)));
  }
}
