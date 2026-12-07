import { Component, inject, signal } from '@angular/core';
import { Button } from '../../shared/button/button';
import { Chip } from '../../shared/chip/chip';
import { ConfirmHost } from '../../shared/confirm/confirm-host';
import { ConfirmService } from '../../shared/confirm/confirm-service';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Icon } from '../../shared/icon/icon';
import { ICONS, type IconName } from '../../shared/icon/icons';
import { Orb } from '../../shared/orb/orb';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { Tag, TAG_COLORS } from '../../shared/tag/tag';
import { ToastHost } from '../../shared/toast/toast-host';
import { ToastService } from '../../shared/toast/toast-service';

/**
 * Catálogo de componentes base, solo en desarrollo (/dev/componentes), para
 * compararlos con el sistema de diseño y con la pantalla «Estados de interacción».
 */
@Component({
  selector: 'app-catalog-page',
  imports: [Button, Chip, ConfirmHost, EmptyState, Icon, Orb, PromptField, Tag, ToastHost],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.sass',
})
export class CatalogPage {
  protected readonly icons = Object.keys(ICONS) as IconName[];
  protected readonly tagColors = TAG_COLORS;
  protected readonly selected = signal('Nivel · Intermedio');
  protected readonly chips = ['Cocina', 'Nivel · Intermedio', 'Tiempo', 'Sorpréndeme'];
  protected readonly sent = signal('');
  protected readonly confirmed = signal('');

  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected showError(): void {
    this.toasts.show({
      kind: 'error',
      title: 'No se pudo generar la receta',
      text: 'Tu petición sigue en el campo.',
      action: { label: 'Reintentar', run: () => this.sent.set('Reintentar pulsado') },
    });
  }

  protected showOffline(): void {
    this.toasts.show({
      kind: 'offline',
      title: 'Sin conexión',
      text: 'Puedes ver y cocinar tus recetas guardadas.',
    });
  }

  protected showInfo(): void {
    this.toasts.show({ kind: 'info', title: 'Receta guardada', duration: 3000 });
  }

  protected async askDelete(): Promise<void> {
    const ok = await this.confirm.ask({
      title: '¿Eliminar esta receta?',
      text: '«Pollo al curry con arroz basmati» se borrará de tus recetas y de la semana. No se puede deshacer.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    this.confirmed.set(ok ? 'Confirmado' : 'Cancelado');
  }
}
