import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { cuisineColor } from '../../core/recipes/cuisine-color';
import { totalMinutes } from '../../core/recipes/recipe';
import { searchRecipes } from '../../core/recipes/search';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { Icon } from '../../shared/icon/icon';
import { Tag } from '../../shared/tag/tag';

/**
 * Diálogo para elegir una receta guardada para un hueco de la semana, con
 * búsqueda. Usa <dialog> nativo: atrapa el foco, cierra con Escape y al
 * pulsar fuera.
 */
@Component({
  selector: 'app-recipe-picker',
  imports: [Icon, Tag],
  template: `
    <dialog #dialog closedby="any" aria-labelledby="elegir-receta" (close)="closed.emit()">
      <div class="head">
        <div>
          <h2 id="elegir-receta">Elige una receta</h2>
          <p>{{ subtitle() }}</p>
        </div>
        <button type="button" class="close" aria-label="Cerrar" (click)="close()">
          <app-icon name="close" />
        </button>
      </div>
      @if (recipes().length > 0) {
        <label class="search">
          <app-icon name="search" [size]="20" />
          <input
            #search
            type="search"
            placeholder="Buscar en tus recetas"
            aria-label="Buscar en tus recetas"
            [value]="query()"
            (input)="query.set(search.value)"
          />
        </label>
        <ul class="list">
          @for (recipe of results(); track recipe.id) {
            <li>
              <button type="button" (click)="choose(recipe.id)">
                <span class="thumb"></span>
                <span class="body">
                  <span class="title">{{ recipe.title }}</span>
                  <span class="meta">
                    <app-tag [color]="color(recipe.cuisine)">{{ recipe.cuisine }}</app-tag>
                    {{ minutes(recipe) }} min
                  </span>
                </span>
              </button>
            </li>
          } @empty {
            <li class="none">Ninguna receta coincide con «{{ query().trim() }}».</li>
          }
        </ul>
      } @else {
        <p class="none">Aún no tienes recetas guardadas. Pídele una a Simmer o genera el menú.</p>
      }
    </dialog>
  `,
  styleUrl: './recipe-picker.sass',
})
export class RecipePicker {
  readonly recipes = input.required<StoredRecipe[]>();
  /** Día y comida del hueco, para el subtítulo. */
  readonly subtitle = input('');
  readonly chosen = output<string>();
  readonly closed = output<void>();

  protected readonly query = signal('');
  protected readonly results = computed(() => searchRecipes(this.recipes(), this.query()));
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (!el.open) el.showModal?.();
    });
  }

  protected color(cuisine: string) {
    return cuisineColor(cuisine);
  }

  protected minutes(recipe: StoredRecipe) {
    return totalMinutes(recipe);
  }

  protected choose(id: string): void {
    this.chosen.emit(id);
    this.close();
  }

  protected close(): void {
    const el = this.dialog().nativeElement;
    if (el.open) el.close();
    else this.closed.emit();
  }
}
