import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import {
  addCustomCuisine,
  BASE_CUISINES,
  clampServings,
  MAX_MINUTES,
  MAX_SERVINGS,
  MIN_SERVINGS,
  type Preferences,
  SKILL_LEVELS,
  toggleCuisine,
} from '../../core/preferences/preferences';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { Button } from '../../shared/button/button';
import { Chip } from '../../shared/chip/chip';
import { Icon } from '../../shared/icon/icon';

/**
 * Menú de usuario: la cuenta, las preferencias por defecto y cerrar sesión.
 * En móvil es una hoja que sube desde abajo; en escritorio, un panel bajo el
 * botón de usuario. Usa <dialog> nativo: foco atrapado y cierre con Escape o
 * pulsando fuera.
 */
@Component({
  selector: 'app-user-menu',
  imports: [Button, Chip, Icon],
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.sass',
})
export class UserMenu {
  readonly open = model(false);

  private readonly auth = inject(AuthService);
  private readonly prefsService = inject(PreferencesService);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly name = computed(() => displayName(this.auth.user()?.displayName));
  protected readonly initial = computed(() => this.name().charAt(0).toUpperCase());
  protected readonly prefs = this.prefsService.preferences;
  protected readonly cuisines = computed(() => [...BASE_CUISINES, ...this.prefs().customCuisines]);
  protected readonly levels = SKILL_LEVELS;
  protected readonly times = MAX_MINUTES;
  protected readonly minServings = MIN_SERVINGS;
  protected readonly maxServings = MAX_SERVINGS;
  protected readonly addingCuisine = signal(false);

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) el.showModal?.();
      if (!this.open() && el.open) el.close();
    });
  }

  protected close(): void {
    this.open.set(false);
    this.addingCuisine.set(false);
  }

  protected update(change: Partial<Preferences>): void {
    void this.prefsService.save({ ...this.prefs(), ...change });
  }

  protected toggle(cuisine: string): void {
    this.update({ cuisines: toggleCuisine(this.prefs().cuisines, cuisine) });
  }

  protected addCuisine(name: string): void {
    void this.prefsService.save(addCustomCuisine(this.prefs(), name));
    this.addingCuisine.set(false);
  }

  protected changeServings(delta: number): void {
    this.update({ servings: clampServings(this.prefs().servings + delta) });
  }

  protected async signOut(): Promise<void> {
    this.close();
    await this.auth.signOut();
    await this.router.navigateByUrl('/entrar');
  }
}

/** Nombre de pila para el saludo y el menú; «Tú» si la cuenta no tiene nombre. */
export function displayName(fullName: string | null | undefined): string {
  return fullName?.trim().split(/\s+/)[0] || 'Tú';
}
