import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { recipeIdOf, isProposal, type WeekPlan } from '../../core/planner/plan';
import { PlansRepository } from '../../core/planner/plans-repository';
import {
  addDays,
  dayLabel,
  isoDate,
  type Meal,
  MEALS,
  slotKey,
  weekIdOf,
} from '../../core/planner/week';
import { Icon } from '../../shared/icon/icon';
import { PlannerStore } from './planner-store';

/** Días que se ofrecen al añadir una receta a la semana: desde hoy, dos semanas. */
const DAYS_AHEAD = 14;

interface PickerDay {
  date: string;
  label: string;
  meals: { meal: Meal; label: string; taken: string | null }[];
}

/**
 * Diálogo para poner una receta en un hueco de la semana desde su página:
 * los próximos catorce días con comida y cena, indicando lo que ya hay.
 */
@Component({
  selector: 'app-slot-picker',
  imports: [Icon],
  template: `
    <dialog #dialog closedby="any" aria-labelledby="anadir-semana" (close)="closed.emit()">
      <div class="head">
        <div>
          <h2 id="anadir-semana">Añadir a la semana</h2>
          <p>{{ title() }}</p>
        </div>
        <button type="button" class="close" aria-label="Cerrar" (click)="close()">
          <app-icon name="close" />
        </button>
      </div>
      <ul class="days">
        @for (day of days(); track day.date) {
          <li>
            <span class="day">{{ day.label }}</span>
            <span class="meals">
              @for (m of day.meals; track m.meal) {
                <button
                  type="button"
                  [class.taken]="m.taken"
                  [attr.aria-label]="
                    day.label +
                    ', ' +
                    m.label.toLowerCase() +
                    (m.taken ? ' (ahora: ' + m.taken + ')' : '')
                  "
                  [attr.title]="m.taken ? 'Ahora: ' + m.taken : null"
                  (click)="choose(day.date, m.meal)"
                >
                  {{ m.label }}
                </button>
              }
            </span>
          </li>
        }
      </ul>
      <p class="note">Si el hueco ya tiene algo, se sustituye.</p>
    </dialog>
  `,
  styleUrl: './slot-picker.sass',
})
export class SlotPicker {
  readonly title = input.required<string>();
  readonly chosen = output<{ date: string; meal: Meal }>();
  readonly closed = output<void>();

  private readonly plans = inject(PlansRepository);
  private readonly planner = inject(PlannerStore);
  private readonly start = new Date();
  private readonly dates = Array.from({ length: DAYS_AHEAD }, (_, i) =>
    isoDate(addDays(this.start, i)),
  );
  /** Semanas que tocan esos días (dos o tres), cada una en tiempo real. */
  private readonly weeks = [
    ...new Set(this.dates.map((d) => weekIdOf(new Date(`${d}T12:00:00`)))),
  ].map((id) => this.plans.watchWeek(signal(id)));

  protected readonly days = computed<PickerDay[]>(() => {
    const slots = Object.assign(
      {},
      ...this.weeks.map((w) => (w() as WeekPlan | null)?.slots ?? {}),
    ) as WeekPlan['slots'];
    const today = this.dates[0];
    return this.dates.map((date) => ({
      date,
      label: date === today ? `Hoy, ${dayLabel(date).toLowerCase()}` : dayLabel(date),
      meals: MEALS.map(({ value, label }) => {
        const slot = slots[slotKey(date, value)];
        const taken = isProposal(slot)
          ? slot.proposal.title
          : (this.planner.titleOf(recipeIdOf(slot)) ?? null);
        return { meal: value, label, taken };
      }),
    }));
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (!el.open) el.showModal?.();
    });
  }

  protected choose(date: string, meal: Meal): void {
    this.chosen.emit({ date, meal });
    this.close();
  }

  protected close(): void {
    const el = this.dialog().nativeElement;
    if (el.open) el.close();
    else this.closed.emit();
  }
}
