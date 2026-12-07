import { Service, signal } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** La acción no se puede deshacer: el botón va en rojo. */
  destructive?: boolean;
}

interface PendingConfirm extends ConfirmRequest {
  resolve: (confirmed: boolean) => void;
}

/**
 * Diálogo de confirmación para acciones que no se pueden deshacer.
 * `await confirm.ask({...})` devuelve true si se confirma.
 */
@Service()
export class ConfirmService {
  private readonly pendingRequest = signal<PendingConfirm | null>(null);
  readonly pending = this.pendingRequest.asReadonly();

  ask(request: ConfirmRequest): Promise<boolean> {
    this.pendingRequest()?.resolve(false);
    return new Promise((resolve) => this.pendingRequest.set({ ...request, resolve }));
  }

  answer(confirmed: boolean): void {
    this.pendingRequest()?.resolve(confirmed);
    this.pendingRequest.set(null);
  }
}
