import { Component, computed, input, output, signal } from '@angular/core';
import { categoryOf, type PantryItem } from '../../core/pantry/pantry';
import { Icon } from '../../shared/icon/icon';
import { Tag } from '../../shared/tag/tag';

/** Distancia que hay que deslizar para que la fila haga su acción. */
const THRESHOLD = 90;
const MAX_DRAG = 150;

/**
 * Fila de la despensa. En móvil se desliza: a la derecha va a la compra y a la
 * izquierda se quita; tocarla enseña los mismos botones, para quien no use el
 * gesto. En escritorio los botones están siempre a la vista.
 */
@Component({
  // Va sobre el <li> de la lista para no romper su semántica.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'li[app-pantry-row]',
  imports: [Icon, Tag],
  templateUrl: './pantry-row.html',
  styleUrl: './pantry-row.sass',
  host: { '[class.row--desktop]': 'desktop()' },
})
export class PantryRow {
  readonly item = input.required<PantryItem>();
  readonly desktop = input(false);
  readonly buy = output<void>();
  readonly remove = output<void>();

  protected readonly category = computed(() => categoryOf(this.item().category));
  protected readonly open = signal(false);
  protected readonly dx = signal(0);
  protected readonly dragging = signal(false);

  private start: { x: number; y: number; id: number } | null = null;
  private moved = false;

  protected down(event: PointerEvent): void {
    if (this.desktop() || event.button !== 0) return;
    this.start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    this.moved = false;
  }

  protected move(event: PointerEvent): void {
    if (!this.start || event.pointerId !== this.start.id) return;
    const dx = event.clientX - this.start.x;
    const dy = event.clientY - this.start.y;
    if (!this.dragging()) {
      // Solo es un deslizamiento si va más en horizontal que en vertical.
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      this.dragging.set(true);
      this.moved = true;
      this.open.set(false);
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    }
    this.dx.set(Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dx)));
  }

  protected up(): void {
    const dx = this.dx();
    this.start = null;
    this.dragging.set(false);
    this.dx.set(0);
    if (dx > THRESHOLD) this.buy.emit();
    else if (dx < -THRESHOLD) this.remove.emit();
  }

  /** Un toque sin deslizar abre o cierra los botones. */
  protected tap(): void {
    if (this.moved) {
      this.moved = false;
      return;
    }
    if (!this.desktop()) this.open.update((open) => !open);
  }
}
