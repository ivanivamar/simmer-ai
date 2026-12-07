import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { AppUpdates } from '../../core/pwa/app-updates';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { ConfirmHost } from '../../shared/confirm/confirm-host';
import { Icon } from '../../shared/icon/icon';
import type { IconName } from '../../shared/icon/icons';
import { Orb } from '../../shared/orb/orb';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { ToastHost } from '../../shared/toast/toast-host';
import { ToastService } from '../../shared/toast/toast-service';
import { displayName, UserMenu } from '../settings/user-menu';

interface Section {
  path: string;
  label: string;
  icon: IconName;
}

export const SECTIONS: Section[] = [
  { path: '/recetas', label: 'Recetas', icon: 'menu_book' },
  { path: '/despensa', label: 'Despensa', icon: 'inventory_2' },
  { path: '/semana', label: 'Semana', icon: 'calendar_month' },
];

/**
 * Armazón de las tres secciones: barra superior con búsqueda y menú de
 * usuario, contenido y, abajo, el campo de petición a la IA. En móvil las
 * secciones van en una barra de pestañas abajo; en escritorio, arriba.
 */
@Component({
  selector: 'app-shell',
  imports: [
    ConfirmHost,
    Icon,
    Orb,
    PromptField,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ToastHost,
    UserMenu,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.sass',
  // Aquí y no en la raíz: las preferencias solo existen con sesión, y así
  // Firestore no entra en la carga inicial.
  providers: [PreferencesService],
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  protected readonly sections = SECTIONS;
  protected readonly desktop = mediaQuery(DESKTOP_QUERY);
  protected readonly menuOpen = signal(false);
  protected readonly request = signal('');
  protected readonly initial = computed(() =>
    displayName(this.auth.user()?.displayName).charAt(0).toUpperCase(),
  );

  constructor() {
    // Los avisos de versión nueva se muestran aquí, donde está el ToastHost.
    inject(AppUpdates).start();
  }

  protected onRequest(): void {
    // La generación llega en la fase 1; mientras, el campo avisa y conserva el texto.
    this.toasts.show({
      kind: 'info',
      title: 'Simmer todavía no sabe cocinar',
      text: 'La generación de recetas llega en la siguiente fase.',
      duration: 4000,
    });
  }
}
