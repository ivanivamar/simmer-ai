import { DestroyRef, inject, Service } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { ToastService } from '../../shared/toast/toast-service';

/** Cada cuánto se busca una versión nueva mientras la app está abierta. */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * Avisa cuando hay una versión nueva de la app y la carga al aceptar. Busca
 * versiones al abrir la app, cada seis horas y al volver a ella.
 */
@Service()
export class AppUpdates {
  // Opcional: sin provideServiceWorker (tests) no hay nada que vigilar.
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private started = false;

  start(reload: () => void = () => location.reload()): void {
    const updates = this.updates;
    if (this.started || !updates?.isEnabled) return;
    this.started = true;

    const versions = updates.versionUpdates.subscribe((event) => {
      if (event.type !== 'VERSION_READY') return;
      this.toasts.show({
        kind: 'info',
        title: 'Hay una versión nueva de Simmer',
        text: 'Actualiza para usarla; no perderás nada de lo guardado.',
        action: { label: 'Actualizar', run: reload },
      });
    });
    const broken = updates.unrecoverable.subscribe(() => {
      this.toasts.show({
        kind: 'error',
        title: 'La app necesita recargarse',
        text: 'Una versión guardada ha quedado incompleta.',
        action: { label: 'Recargar', run: reload },
      });
    });

    const check = () => void updates.checkForUpdate().catch(() => undefined);
    const onVisible = () => document.visibilityState === 'visible' && check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', onVisible);

    this.destroyRef.onDestroy(() => {
      versions.unsubscribe();
      broken.unsubscribe();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }
}
