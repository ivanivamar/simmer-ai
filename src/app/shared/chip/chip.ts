import { booleanAttribute, Component, input } from '@angular/core';

/**
 * Chip del sistema de diseño sobre un <button> nativo. Todas las chips son
 * iguales; la seleccionada lleva aria-pressed="true".
 */
@Component({
  // Componente de atributo sobre el elemento nativo, para no perder su accesibilidad.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appChip]',
  template: '<ng-content />',
  styleUrl: './chip.sass',
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
    '[class.chip--raised]': 'raised()',
  },
})
export class Chip {
  readonly selected = input(false, { transform: booleanAttribute });
  /** Encima de una superficie (surface), la chip usa surface-raised. */
  readonly raised = input(false, { transform: booleanAttribute });
}
