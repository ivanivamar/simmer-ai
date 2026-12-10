import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth-service';
import { AREA_BASE } from '../../core/layout/area-base';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { AppUpdates } from '../../core/pwa/app-updates';
import { Icon } from '../../shared/icon/icon';
import type { IconName } from '../../shared/icon/icons';
import { Orb } from '../../shared/orb/orb';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { GenerationStore } from '../generate/generation-store';
import { RecipeSearch } from '../recipes/recipe-search';
import { displayName, UserMenu } from '../settings/user-menu';

interface Section {
  path: string;
  label: string;
  icon: IconName;
}

export const SECTIONS: Section[] = [
  { path: 'recetas', label: 'Recetas', icon: 'menu_book' },
  { path: 'despensa', label: 'Despensa', icon: 'inventory_2' },
  { path: 'semana', label: 'Semana', icon: 'calendar_month' },
];

/**
 * Armazón de las tres secciones: barra superior con búsqueda y menú de
 * usuario, contenido y, abajo, el campo de petición a la IA. En móvil las
 * secciones van en una barra de pestañas abajo; en escritorio, arriba.
 */
@Component({
  selector: 'app-shell',
  imports: [Icon, Orb, PromptField, RouterLink, RouterLinkActive, RouterOutlet, UserMenu],
  templateUrl: './shell.html',
  styleUrl: './shell.sass',
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly store = inject(GenerationStore);
  protected readonly search = inject(RecipeSearch);
  protected readonly base = inject(AREA_BASE);

  protected readonly sections = SECTIONS;
  protected readonly desktop = mediaQuery(DESKTOP_QUERY);
  protected readonly menuOpen = signal(false);
  /** La página actual lleva su propio campo de petición en escritorio (el inicio). */
  private readonly routeData = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.childData()),
    ),
    { initialValue: this.childData() },
  );
  protected readonly promptInPage = computed(() => !!this.routeData()['promptInPage']);
  /** La página usa todo el ancho en escritorio (la Semana, con sus siete columnas). */
  protected readonly wide = computed(() => !!this.routeData()['wide']);
  protected readonly initial = computed(() =>
    displayName(this.auth.user()?.displayName).charAt(0).toUpperCase(),
  );

  constructor() {
    // Los avisos de versión nueva se muestran aquí, donde está el ToastHost.
    inject(AppUpdates).start();
  }

  /** Los resultados se ven en Recetas: si se busca desde otra sección, se va allí. */
  protected onSearch(text: string): void {
    this.search.query.set(text);
    const recipes = `${this.base}/recetas`;
    if (this.search.active() && this.router.url.split(/[?#]/)[0] !== recipes) {
      void this.router.navigateByUrl(recipes);
    }
  }

  protected clearSearch(input: HTMLInputElement): void {
    this.search.clear();
    input.focus();
  }

  /** Mira la ruta más profunda activa; durante la navegación puede no estar lista. */
  private childData(): Record<string, unknown> {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data ?? {};
  }
}
