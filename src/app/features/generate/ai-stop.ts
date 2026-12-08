import { Component, input, output } from '@angular/core';
import { Icon } from '../../shared/icon/icon';

/** Barra inferior mientras la IA trabaja: qué está haciendo y botón de detener. */
@Component({
  selector: 'app-ai-stop',
  imports: [Icon],
  template: `
    <p class="status" aria-live="polite">{{ status() }}</p>
    <button type="button" class="stop" [attr.aria-label]="label()" (click)="stop.emit()">
      <app-icon name="stop" [size]="22" filled />
    </button>
  `,
  styleUrl: './ai-stop.sass',
})
export class AiStop {
  readonly status = input.required<string>();
  readonly label = input.required<string>();
  readonly stop = output<void>();
}
