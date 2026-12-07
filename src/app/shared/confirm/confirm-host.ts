import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { Button } from '../button/button';
import { ConfirmService } from './confirm-service';

/**
 * Pinta el diálogo de ConfirmService con <dialog> nativo, que ya atrapa el
 * foco, cierra con Escape y oscurece el fondo. Va una vez, en el armazón.
 */
@Component({
  selector: 'app-confirm-host',
  imports: [Button],
  templateUrl: './confirm-host.html',
  styleUrl: './confirm-host.sass',
})
export class ConfirmHost {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      const open = this.confirm.pending() !== null;
      if (open && !el.open) el.showModal?.();
      if (!open && el.open) el.close();
    });
  }

  /** Escape o pulsar fuera del diálogo (closedby="any") equivalen a cancelar. */
  protected onClose(): void {
    if (this.confirm.pending()) this.confirm.answer(false);
  }
}
