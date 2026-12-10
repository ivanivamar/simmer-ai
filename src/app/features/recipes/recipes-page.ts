import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth-service';
import { AREA_BASE } from '../../core/layout/area-base';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { searchRecipes } from '../../core/recipes/search';
import { Button } from '../../shared/button/button';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Icon } from '../../shared/icon/icon';
import { Orb } from '../../shared/orb/orb';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { GenerationStore } from '../generate/generation-store';
import { RequestChips } from '../generate/request-chips';
import { displayName } from '../settings/user-menu';
import { RecipeCard } from './recipe-card';
import { RecipeSearch } from './recipe-search';
import { RouterLink } from '@angular/router';
import { MEAL_LABEL, type Meal } from '../../core/planner/week';
import { DIFFICULTY_LABEL, totalMinutes } from '../../core/recipes/recipe';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { PlannerStore } from '../planner/planner-store';

/** Ideas de petición para cuando aún no hay recetas. */
const IDEAS = ['Algo rápido con pollo y arroz', 'Una cena ligera para dos', 'Un postre sin horno'];

/**
 * Inicio: saludo, petición con sus chips y la cuadrícula de tus recetas.
 * Mientras hay texto en el buscador, muestra los resultados en su lugar.
 */
@Component({
  selector: 'app-recipes-page',
  imports: [Button, EmptyState, Icon, Orb, PromptField, RecipeCard, RequestChips, RouterLink],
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
  protected readonly search = inject(RecipeSearch);
  protected readonly results = computed(() => {
    const list = this.recipes();
    return list ? searchRecipes(list, this.search.query()) : null;
  });

  protected readonly planner = inject(PlannerStore);

  protected mealLabel(meal: Meal): string {
    return MEAL_LABEL[meal].toLowerCase();
  }

  protected todayMeta(recipe: StoredRecipe): string {
    return [recipe.cuisine, `${totalMinutes(recipe)} min`, DIFFICULTY_LABEL[recipe.difficulty]]
      .filter(Boolean)
      .join(' · ');
  }

  protected useIdea(idea: string): void {
    this.store.draft.set(idea);
    this.store.start();
  }

  /** Sin resultados: pide a Simmer una receta con lo que se buscaba. */
  protected askSimmer(): void {
    this.store.draft.set(this.search.query().trim());
    this.search.clear();
    this.store.start();
  }
}
