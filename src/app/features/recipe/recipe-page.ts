import { Component, computed, inject, input, Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import { RecipesRepository, type RecipeState } from '../../core/recipes/recipes-repository';
import { Button } from '../../shared/button/button';
import { FocusLayout } from '../../shared/focus-layout/focus-layout';
import { Orb } from '../../shared/orb/orb';
import { RecipeView } from './recipe-view';

/** Página de una receta guardada: /recetas/:id. */
@Component({
  selector: 'app-recipe-page',
  imports: [Button, FocusLayout, Orb, RecipeView],
  template: `
    <app-focus-layout backLabel="Volver a recetas" (back)="back()">
      <span header-center class="by"><app-orb [size]="22" />Receta de Simmer</span>
      <div panel>
        @switch (state().status) {
          @case ('ready') {
            @if (recipe(); as recipe) {
              <app-recipe-view [recipe]="recipe" />
            }
          }
          @case ('loading') {
            <p class="note" aria-live="polite">Cargando la receta…</p>
          }
          @case ('missing') {
            <div class="note">
              <p>Esta receta ya no existe.</p>
              <button appButton variant="primary-ink" (click)="back()">Ir a tus recetas</button>
            </div>
          }
          @default {
            <p class="note">No se pudo cargar la receta. Comprueba la conexión.</p>
          }
        }
      </div>
    </app-focus-layout>
  `,
  styles: `
    .by
      display: inline-flex
      align-items: center
      gap: 8px
      font-size: 14px

    .note
      margin: 0
      padding: 48px 24px
      display: flex
      flex-direction: column
      align-items: center
      gap: 16px
      text-align: center
      color: var(--panel-ink-muted)
      font-weight: 600

      p
        margin: 0
  `,
})
export class RecipePage {
  /** Viene de la ruta (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly repo = inject(RecipesRepository);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly base = inject(AREA_BASE);

  protected readonly state = computed<RecipeState>(() => this.watched()());
  protected readonly recipe = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.recipe : null;
  });

  private watchedId = '';
  private watchedState?: ReturnType<RecipesRepository['watch']>;

  /** Empieza a seguir la receta del id actual (y cambia si cambia el id). */
  private watched() {
    const id = this.id();
    if (id !== this.watchedId || !this.watchedState) {
      this.watchedId = id;
      this.watchedState = runInInjectionContext(this.injector, () => this.repo.watch(id));
    }
    return this.watchedState;
  }

  protected back(): void {
    void this.router.navigateByUrl(`${this.base}/recetas`);
  }
}
