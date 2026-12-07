import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { AREA_BASE } from '../../core/layout/area-base';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { DIFFICULTY_LABEL, totalMinutes } from '../../core/recipes/recipe';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { Icon } from '../../shared/icon/icon';
import { Orb } from '../../shared/orb/orb';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { GenerationStore } from '../generate/generation-store';
import { RequestChips } from '../generate/request-chips';
import { displayName } from '../settings/user-menu';

/** Ideas de petición para cuando aún no hay recetas. */
const IDEAS = ['Algo rápido con pollo y arroz', 'Una cena ligera para dos', 'Un postre sin horno'];

/**
 * Inicio: saludo, petición con sus chips y tus recetas. La cuadrícula con
 * imágenes, favoritas y búsqueda llega en la fase 2; de momento, una lista.
 */
@Component({
  selector: 'app-recipes-page',
  imports: [Icon, Orb, PromptField, RequestChips, RouterLink],
  templateUrl: './recipes-page.html',
  styleUrl: './recipes-page.sass',
})
export class RecipesPage {
  protected readonly store = inject(GenerationStore);
  private readonly auth = inject(AuthService);
  protected readonly desktop = mediaQuery(DESKTOP_QUERY);
  protected readonly recipes = inject(RecipesRepository).watchAll();
  protected readonly name = computed(() => displayName(this.auth.user()?.displayName));
  protected readonly ideas = IDEAS;
  protected readonly base = inject(AREA_BASE);

  protected meta(recipe: {
    cuisine: string;
    prepMinutes: number;
    cookMinutes: number;
    difficulty: keyof typeof DIFFICULTY_LABEL;
  }): string {
    return [
      recipe.cuisine,
      `${totalMinutes(recipe)} min`,
      DIFFICULTY_LABEL[recipe.difficulty],
    ].join(' · ');
  }

  protected useIdea(idea: string): void {
    this.store.draft.set(idea);
    this.store.start();
  }
}
