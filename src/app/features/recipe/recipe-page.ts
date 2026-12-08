import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  Injector,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import {
  RecipesRepository,
  type RecipePatch,
  type RecipeState,
} from '../../core/recipes/recipes-repository';
import { Button } from '../../shared/button/button';
import { ConfirmService } from '../../shared/confirm/confirm-service';
import { FocusLayout } from '../../shared/focus-layout/focus-layout';
import { Icon } from '../../shared/icon/icon';
import { Orb } from '../../shared/orb/orb';
import { ToastService } from '../../shared/toast/toast-service';
import { RecipeView, type Rating } from './recipe-view';

/** Página de una receta guardada: /recetas/:id. */
@Component({
  selector: 'app-recipe-page',
  imports: [Button, FocusLayout, Icon, Orb, RecipeView],
  templateUrl: './recipe-page.html',
  styleUrl: './recipe-page.sass',
  host: { '(keydown.escape)': 'closeMenu(true)' },
})
export class RecipePage {
  /** Viene de la ruta (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly repo = inject(RecipesRepository);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly base = inject(AREA_BASE);

  protected readonly state = computed<RecipeState>(() => this.watched()());
  protected readonly recipe = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.recipe : null;
  });

  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild('menuButton', {
    read: ElementRef<HTMLButtonElement>,
  });
  private readonly firstItem = viewChild<ElementRef<HTMLButtonElement>>('firstItem');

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

  protected toggleFavorite(): void {
    const recipe = this.recipe();
    if (recipe) this.save({ favorite: !recipe.favorite });
  }

  protected rate(rating: Rating): void {
    this.save({ rating });
  }

  /**
   * Sin conexión, Firestore aplica el cambio en local al momento y la promesa
   * no se cumple hasta sincronizar: por eso no se espera, solo se vigila el error.
   */
  private save(patch: RecipePatch): void {
    this.repo.update(this.id(), patch).catch(() =>
      this.toasts.show({
        kind: 'error',
        title: 'No se pudo guardar el cambio',
        text: 'Inténtalo de nuevo en un momento.',
        duration: 5000,
      }),
    );
  }

  protected toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenu(true);
      return;
    }
    this.menuOpen.set(true);
    setTimeout(() => this.firstItem()?.nativeElement.focus());
  }

  protected closeMenu(returnFocus = false): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    if (returnFocus) this.menuButton()?.nativeElement.focus();
  }

  protected async askDelete(): Promise<void> {
    const recipe = this.recipe();
    this.closeMenu();
    if (!recipe) return;
    const confirmed = await this.confirm.ask({
      title: '¿Eliminar esta receta?',
      text: `«${recipe.title}» se borrará de tus recetas. No se puede deshacer.`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!confirmed) {
      this.menuButton()?.nativeElement.focus();
      return;
    }
    // Se sale antes de borrar para no ver un instante «Esta receta ya no existe».
    // Como al guardar, el borrado local es inmediato aunque no haya conexión.
    this.back();
    this.toasts.show({ kind: 'info', title: 'Receta eliminada', duration: 4000 });
    this.repo.remove(recipe.id).catch(() =>
      this.toasts.show({
        kind: 'error',
        title: 'No se pudo eliminar la receta',
        text: 'Comprueba la conexión e inténtalo de nuevo.',
        duration: 6000,
      }),
    );
  }
}
