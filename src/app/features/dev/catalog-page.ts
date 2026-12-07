import { Component, signal } from '@angular/core';
import { Button } from '../../shared/button/button';
import { Chip } from '../../shared/chip/chip';
import { Icon } from '../../shared/icon/icon';
import { ICONS, type IconName } from '../../shared/icon/icons';
import { Orb } from '../../shared/orb/orb';
import { Tag, TAG_COLORS } from '../../shared/tag/tag';

/**
 * Catálogo de componentes base, solo en desarrollo (/dev/componentes), para
 * compararlos con el sistema de diseño y con la pantalla «Estados de interacción».
 */
@Component({
  selector: 'app-catalog-page',
  imports: [Button, Chip, Icon, Orb, Tag],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.sass',
})
export class CatalogPage {
  protected readonly icons = Object.keys(ICONS) as IconName[];
  protected readonly tagColors = TAG_COLORS;
  protected readonly selected = signal('Nivel · Intermedio');
  protected readonly chips = ['Cocina', 'Nivel · Intermedio', 'Tiempo', 'Sorpréndeme'];
}
