import { Component, computed, inject } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icons';
import { ToastService } from './toast-service';

const ICON: Record<string, IconName> = { error: 'error', offline: 'wifi_off', info: 'check' };

/** Pinta el aviso actual de ToastService. Va una vez, en el armazón de la app. */
@Component({
  selector: 'app-toast-host',
  imports: [Icon],
  templateUrl: './toast-host.html',
  styleUrl: './toast-host.sass',
})
export class ToastHost {
  protected readonly toasts = inject(ToastService);
  protected readonly icon = computed(() => ICON[this.toasts.current()?.kind ?? 'info']);

  protected run(action: () => void): void {
    this.toasts.dismiss();
    action();
  }
}
