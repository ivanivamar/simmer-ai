import { booleanAttribute, Component, computed, input } from '@angular/core';
import { ICONS, type IconName } from './icons';

/**
 * Icono de Material Symbols redondeado. Toma el color del texto que lo rodea.
 * Es decorativo: el botón que lo contenga debe llevar su propia etiqueta.
 */
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 -960 960 960" [attr.width]="size()" [attr.height]="size()" aria-hidden="true">
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host
      display: inline-flex
      flex-shrink: 0
      line-height: 0

    svg
      fill: currentcolor
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  /** Tamaño en píxeles; 20 es el habitual en botones y filas. */
  readonly size = input(20);
  /** Relleno, para estados marcados (favorita, valoración elegida). */
  readonly filled = input(false, { transform: booleanAttribute });

  protected readonly path = computed(() => {
    const icon = ICONS[this.name()];
    return this.filled() ? icon.fill : icon.outline;
  });
}
