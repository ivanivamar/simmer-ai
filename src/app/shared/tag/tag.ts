import { Component, input } from '@angular/core';

export const TAG_COLORS = ['yellow', 'red', 'violet', 'green', 'blue', 'pink'] as const;
export type TagColor = (typeof TAG_COLORS)[number];

/** Etiqueta de color para la cocina de una receta o la categoría de un ingrediente. */
@Component({
  selector: 'app-tag',
  template: '<ng-content />',
  styles: `
    :host
      display: inline-block
      padding: 3px 9px
      border-radius: var(--radius-pill)
      font-size: 12px
      line-height: 16px
      font-weight: 700
      white-space: nowrap
      color: var(--tag)
      background: color-mix(in srgb, var(--tag) 16%, transparent)
  `,
  host: { '[style.--tag]': '"var(--tag-" + color() + ")"' },
})
export class Tag {
  readonly color = input<TagColor>('yellow');
}
