import { computed, signal, type Signal } from '@angular/core';
import { planFrom, recipeIdOf, type Slot, type WeekPlan } from '../app/core/planner/plan';
import type { PlansRepository } from '../app/core/planner/plans-repository';

/** Sustituto de PlansRepository para tests: las semanas en memoria. */
export class FakePlans implements Pick<PlansRepository, 'watchWeek' | 'setSlots' | 'removeRecipe'> {
  readonly weeks = signal<Record<string, Record<string, Slot>>>({});

  watchWeek(weekId: Signal<string>): Signal<WeekPlan | null> {
    return computed(() => planFrom(weekId(), { slots: this.weeks()[weekId()] ?? {} }));
  }

  setSlots = vi.fn(async (weekId: string, slots: Record<string, Slot | null>) => {
    this.weeks.update((weeks) => {
      const week = { ...(weeks[weekId] ?? {}) };
      for (const [key, slot] of Object.entries(slots)) {
        if (slot) week[key] = slot;
        else delete week[key];
      }
      return { ...weeks, [weekId]: week };
    });
  });

  removeRecipe = vi.fn(async (recipeId: string) => {
    this.weeks.update((weeks) =>
      Object.fromEntries(
        Object.entries(weeks).map(([id, week]) => [
          id,
          Object.fromEntries(Object.entries(week).filter(([, s]) => recipeIdOf(s) !== recipeId)),
        ]),
      ),
    );
  });
}
