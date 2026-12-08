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
import { DIFFICULTY_LABEL, type Recipe, totalMinutes } from '../../core/recipes/recipe';
import { Icon } from '../../shared/icon/icon';

const MIN_SERVINGS = 1;
const MAX_SERVINGS = 12;
/** Con más ingredientes que esto, la lista se pliega y enseña los primeros. */
const FOLD_AFTER = 5;
const FOLDED_COUNT = 4;

export type Rating = -1 | 0 | 1;

/** Contenido del panel de una receta: imagen, ingredientes y pasos. */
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

  /** Raciones elegidas en pantalla; no cambian la receta guardada. */
  private readonly chosenServings = signal<number | null>(null);
  protected readonly servings = computed(() => this.chosenServings() ?? this.recipe().servings);
  protected readonly minServings = MIN_SERVINGS;
  protected readonly maxServings = MAX_SERVINGS;

  protected readonly meta = computed(() => {
    const r = this.recipe();
    return [r.cuisine, `${totalMinutes(r)} min`, DIFFICULTY_LABEL[r.difficulty]].join(' · ');
  });

  protected readonly ingredients = computed(() => {
    const r = this.recipe();
    return r.ingredients.map((i) => ({
      name: i.name,
      amount: formatQuantity(scaleQuantity(i.quantity, r.servings, this.servings()), i.unit),
    }));
  });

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
