import { Component, input } from '@angular/core';
import { Orb } from '../orb/orb';

/**
 * Lista vacía: el orbe, un título, una frase y, proyectada, una acción o una
 * fila de chips que invite a llenarla.
 */
@Component({
  selector: 'app-empty-state',
  imports: [Orb],
  template: `
    <app-orb [size]="64" glow />
    <h2>{{ title() }}</h2>
    <p>{{ text() }}</p>
    <div class="actions"><ng-content /></div>
  `,
  styleUrl: './empty-state.sass',
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly text = input.required<string>();
}
