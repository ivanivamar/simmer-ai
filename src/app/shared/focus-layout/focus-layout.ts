import { booleanAttribute, Component, input, output } from '@angular/core';
import { Button } from '../button/button';
import { Icon } from '../icon/icon';

/**
 * Pantallas sin pestañas (IA, receta, modo cocina): cabecera mínima con botón
 * de volver, el panel claro que ocupa el alto disponible y una barra inferior.
 * Contenido proyectado: [header-center], [header-end], [panel] y [footer].
 */
@Component({
  selector: 'app-focus-layout',
  imports: [Button, Icon],
  templateUrl: './focus-layout.html',
  styleUrl: './focus-layout.sass',
  host: { '[class.focus--ai]': 'ai()' },
})
export class FocusLayout {
  readonly backLabel = input('Volver');
  /** Fondo del panel con los degradados de la IA (generar y preguntar). */
  readonly ai = input(false, { transform: booleanAttribute });
  readonly back = output<void>();
}
