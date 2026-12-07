import { booleanAttribute, Component, input } from '@angular/core';

/**
 * El orbe: la representación de la IA. Con `working`, mientras la IA genera o
 * cambia algo, un halo de color gira y respira detrás de la esfera y la luz de
 * la esfera se aviva. Es decorativo.
 */
@Component({
  selector: 'app-orb',
  template: `
    @if (working()) {
      <span class="breath"><span class="halo"></span></span>
    }
    <span class="sphere"></span>
  `,
  styleUrl: './orb.sass',
  host: {
    'aria-hidden': 'true',
    '[style.--orb-size.px]': 'size()',
    '[class.orb--working]': 'working()',
    '[class.orb--glow]': 'glow()',
  },
})
export class Orb {
  /** Diámetro en píxeles. */
  readonly size = input(42);
  readonly working = input(false, { transform: booleanAttribute });
  /** Resplandor ámbar alrededor, para los tamaños grandes. */
  readonly glow = input(false, { transform: booleanAttribute });
}
