import { Component, input } from '@angular/core';

export type ButtonVariant =
  /** Píldora clara sobre fondo oscuro: la acción principal. */
  | 'primary'
  /** Píldora oscura dentro del panel claro. */
  | 'primary-ink'
  /** Círculo oscuro con solo un icono (necesita aria-label). */
  | 'round'
  /** Píldora suave dentro del panel claro, para opciones sin elegir. */
  | 'soft'
  /** Sin fondo, en negrita. */
  | 'text';

/**
 * Estilos de botón del sistema de diseño sobre un <button> o un <a> nativo,
 * para conservar su accesibilidad: <button appButton variant="round">.
 */
@Component({
  // Componente de atributo sobre el elemento nativo, para no perder su accesibilidad.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appButton], a[appButton]',
  template: '<ng-content />',
  styleUrl: './button.sass',
  host: {
    '[class]': '"btn btn--" + variant() + (size() === "lg" ? " btn--lg" : "")',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  /** «lg» es el alto de la barra inferior de acciones (58 px). */
  readonly size = input<'md' | 'lg'>('md');
}
