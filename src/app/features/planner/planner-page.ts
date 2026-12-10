import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import { dayLabel, MEAL_LABEL, parseSlotKey } from '../../core/planner/week';
import { Button } from '../../shared/button/button';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Icon } from '../../shared/icon/icon';
import { Orb } from '../../shared/orb/orb';
import { type DayView, PlannerStore } from './planner-store';
import { RecipePicker } from './recipe-picker';

/**
 * Semana: los siete días con comida y cena. En móvil, una tira de días para
 * saltar a cada uno y la lista debajo; en escritorio, siete columnas.
 */
@Component({
  selector: 'app-planner-page',
  imports: [Button, EmptyState, Icon, Orb, RecipePicker, RouterLink],
  templateUrl: './planner-page.html',
  styleUrl: './planner-page.sass',
})
export class PlannerPage {
  protected readonly store = inject(PlannerStore);
  protected readonly base = inject(AREA_BASE);
  protected readonly desktop = mediaQuery(DESKTOP_QUERY);

  /** Hueco para el que se está eligiendo receta. */
  protected readonly picking = signal<string | null>(null);
  protected readonly pickingLabel = computed(() => {
    const slot = parseSlotKey(this.picking() ?? '');
    return slot ? `${dayLabel(slot.date)} · ${MEAL_LABEL[slot.meal].toLowerCase()}` : '';
  });
  /** Con la semana vacía se ve la invitación; «elegir a mano» enseña los huecos. */
  protected readonly manual = signal(false);
  protected readonly showSlots = computed(() => !this.store.empty() || this.manual());

  constructor() {
    this.store.refreshToday();
    // Al cambiar de semana se vuelve a la invitación si la nueva está vacía.
    effect(() => {
      this.store.weekId();
      this.manual.set(false);
    });
  }

  /** En móvil, la tira de días lleva a cada día de la lista. */
  protected goToDay(day: DayView): void {
    document
      .getElementById(`dia-${day.date}`)
      ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  protected pick(recipeId: string): void {
    const slot = parseSlotKey(this.picking() ?? '');
    if (slot) this.store.assign(slot.date, slot.meal, recipeId);
  }
}
