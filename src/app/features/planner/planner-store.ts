import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RecipeAiError } from '../../core/ai/ai-errors';
import type { GenerationContext } from '../../core/ai/prompt';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { proposalRequest } from '../../core/ai/week-menu';
import { AREA_BASE } from '../../core/layout/area-base';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import {
  isProposal,
  type OpenSlot,
  planWeekShopping,
  type Proposal,
  recipeIdOf,
  type Slot,
} from '../../core/planner/plan';
import { PlansRepository } from '../../core/planner/plans-repository';
import {
  addDays,
  currentMeal,
  DAY_INITIALS,
  DAY_NAMES,
  isoDate,
  type Meal,
  MEALS,
  mondayOf,
  rangeLabel,
  slotKey,
  weekDates,
  weekIdOf,
} from '../../core/planner/week';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { ToastService } from '../../shared/toast/toast-service';
import { KitchenStore } from '../pantry/kitchen-store';

/** Lo que muestra un hueco. */
export type SlotView =
  | { kind: 'empty' }
  | { kind: 'recipe'; recipe: StoredRecipe }
  | { kind: 'proposal'; proposal: Proposal; preparing: boolean };

export interface MealView {
  key: string;
  meal: Meal;
  label: string;
  view: SlotView;
}

export interface DayView {
  date: string;
  name: string;
  initial: string;
  day: number;
  today: boolean;
  past: boolean;
  meals: MealView[];
}

/** Lo que toca cocinar hoy, para el inicio. */
export interface TodayMeal {
  meal: Meal;
  recipe: StoredRecipe;
}

/**
 * Estado de la Semana para toda la sesión: qué semana se ve, sus huecos con
 * las recetas, y las acciones (asignar, proponer el menú con Simmer, escribir
 * las recetas propuestas y la compra de la semana). Vive en la zona con
 * sesión para que una propuesta en curso no se pierda al cambiar de pestaña.
 */
@Service({ autoProvided: false })
export class PlannerStore {
  private readonly plans = inject(PlansRepository);
  private readonly recipesRepo = inject(RecipesRepository);
  private readonly pantryRepo = inject(PantryRepository);
  private readonly kitchen = inject(KitchenStore);
  private readonly prefs = inject(PreferencesService);
  private readonly ai = inject(RecipeAi);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly base = inject(AREA_BASE);

  /** Hoy, fijado al abrir la app; se actualiza al volver a la Semana. */
  private readonly now = signal(new Date());
  private readonly offset = signal(0);

  readonly today = computed(() => isoDate(this.now()));
  readonly monday = computed(() => addDays(mondayOf(this.now()), this.offset() * 7));
  readonly weekId = computed(() => weekIdOf(this.monday()));
  readonly range = computed(() => rangeLabel(this.monday()));
  readonly isCurrentWeek = computed(() => this.offset() === 0);

  readonly plan = this.plans.watchWeek(this.weekId);
  private readonly currentWeekId = computed(() => weekIdOf(this.now()));
  private readonly currentPlan = this.plans.watchWeek(this.currentWeekId);
  readonly recipes = this.recipesRepo.watchAll();
  private readonly byId = computed(
    () => new Map((this.recipes() ?? []).map((recipe) => [recipe.id, recipe])),
  );

  /** Título de una receta guardada, o null si no existe (o aún no han cargado). */
  titleOf(id: string | null): string | null {
    return (id && this.byId().get(id)?.title) || null;
  }

  /** Enseña la semana de esa fecha. */
  showWeekOf(date: string): void {
    const target = mondayOf(new Date(`${date}T12:00:00`));
    const current = mondayOf(this.now());
    this.offset.set(Math.round((target.getTime() - current.getTime()) / (7 * 86_400_000)));
  }

  /** Si Simmer está pensando el menú. */
  readonly proposing = signal(false);
  /** Huecos cuya receta está escribiendo Simmer. */
  readonly preparing = signal<ReadonlySet<string>>(new Set());

  readonly days = computed<DayView[] | null>(() => {
    const plan = this.plan();
    if (!plan || !this.recipes()) return null;
    const today = this.today();
    return weekDates(this.monday()).map((date, i) => ({
      date,
      name: DAY_NAMES[i],
      initial: DAY_INITIALS[i],
      day: Number(date.slice(8)),
      today: date === today,
      past: date < today,
      meals: MEALS.map(({ value, label }) => {
        const key = slotKey(date, value);
        return { key, meal: value, label, view: this.viewOf(key, plan.slots[key]) };
      }),
    }));
  });

  /** Si la semana no tiene nada (ni recetas ni propuestas). */
  readonly empty = computed(() => {
    const days = this.days();
    return !!days && days.every((d) => d.meals.every((m) => m.view.kind === 'empty'));
  });

  readonly proposals = computed(() =>
    (this.days() ?? []).flatMap((d) => d.meals.filter((m) => m.view.kind === 'proposal')),
  );

  /** Lo que toca hoy: la comida hasta las 16:00 y después la cena (si no hay, la otra). */
  readonly todayMeal = computed<TodayMeal | null>(() => {
    const plan = this.currentPlan();
    const recipes = this.byId();
    if (!plan) return null;
    const date = isoDate(this.now());
    const first = currentMeal(this.now());
    const order: Meal[] = first === 'lunch' ? ['lunch', 'dinner'] : ['dinner'];
    for (const meal of order) {
      const recipe = recipes.get(recipeIdOf(plan.slots[slotKey(date, meal)]) ?? '');
      if (recipe) return { meal, recipe };
    }
    return null;
  });

  /** Vuelve a la semana actual y actualiza «hoy». */
  refreshToday(): void {
    const now = new Date();
    if (isoDate(now) !== this.today() || now.getHours() !== this.now().getHours()) {
      this.now.set(now);
    }
  }

  previousWeek(): void {
    this.offset.update((n) => n - 1);
  }

  nextWeek(): void {
    this.offset.update((n) => n + 1);
  }

  thisWeek(): void {
    this.offset.set(0);
  }

  /** Pone una receta guardada en un hueco (de cualquier semana). */
  assign(date: string, meal: Meal, recipeId: string): void {
    const weekId = weekIdOf(new Date(`${date}T12:00:00`));
    this.write(weekId, { [slotKey(date, meal)]: { recipeId } }, 'No se pudo añadir a la semana');
  }

  /** Vacía un hueco de la semana que se ve. */
  clear(key: string): void {
    this.write(this.weekId(), { [key]: null }, 'No se pudo quitar');
  }

  /** Huecos libres de la semana que se ve, sin los días que ya han pasado. */
  private openSlots(): OpenSlot[] {
    return (this.days() ?? [])
      .filter((d) => !d.past)
      .flatMap((d) =>
        d.meals
          .filter((m) => m.view.kind === 'empty')
          .map((m) => ({ key: m.key, date: d.date, meal: m.meal })),
      );
  }

  /** Pide a Simmer un plato para cada hueco libre: de momento solo los títulos. */
  async proposeMenu(): Promise<void> {
    if (this.proposing()) return;
    const slots = this.openSlots();
    if (slots.length === 0) {
      this.toasts.show({
        kind: 'info',
        title: 'No quedan huecos libres esta semana',
        text: 'Quita alguna receta para que Simmer proponga otra.',
        duration: 5000,
      });
      return;
    }
    const weekId = this.weekId();
    this.proposing.set(true);
    try {
      const proposals = await this.ai.proposeMenu({ slots, context: await this.context() });
      const update: Record<string, Slot> = {};
      slots.forEach((slot, i) => (update[slot.key] = { proposal: proposals[i] }));
      this.write(weekId, update, 'No se pudo guardar el menú');
    } catch (error) {
      this.showAiError('No se pudo proponer el menú', error);
    } finally {
      this.proposing.set(false);
    }
  }

  /** Escribe la receta completa de una propuesta, la guarda y la deja en su hueco. */
  async prepare(key: string): Promise<boolean> {
    const weekId = this.weekId();
    const slot = this.plan()?.slots[key];
    if (!isProposal(slot) || this.preparing().has(key)) return false;
    const proposal = slot.proposal;
    this.setPreparing(key, true);
    try {
      const request = proposalRequest(proposal);
      const options = proposal.cuisine ? { cuisine: proposal.cuisine } : {};
      const response = await this.ai.generateRecipe({
        request,
        options,
        context: await this.context(),
        noQuestions: true,
      });
      if (response.type !== 'recipe') throw new RecipeAiError('invalid');
      const id = await this.recipesRepo.create(response.recipe, request, options);
      this.write(weekId, { [key]: { recipeId: id } }, 'No se pudo guardar en la semana');
      return true;
    } catch (error) {
      this.showAiError(`No se pudo preparar «${proposal.title}»`, error);
      return false;
    } finally {
      this.setPreparing(key, false);
    }
  }

  /** Escribe una a una todas las propuestas de la semana; se para en el primer fallo. */
  async prepareAll(): Promise<void> {
    for (const { key } of this.proposals()) {
      if (!(await this.prepare(key))) return;
    }
  }

  /** Añade a la compra lo que falta para las recetas de la semana que se ve. */
  weekShopping(): void {
    const byId = this.byId();
    const plan = this.plan();
    const pantry = this.kitchen.pantry();
    const shopping = this.kitchen.shopping();
    if (!plan || !pantry || !shopping) return;
    const ids = [
      ...new Set(
        Object.values(plan.slots)
          .map(recipeIdOf)
          .filter((id) => !!id),
      ),
    ];
    const recipes = ids
      .map((id) => byId.get(id!))
      .filter((r): r is StoredRecipe => !!r)
      .map((recipe) => ({ id: recipe.id, recipe }));
    if (recipes.length === 0) {
      this.toasts.show({
        kind: 'info',
        title: 'Aún no hay recetas en esta semana',
        text: 'Añade alguna para preparar su compra.',
        duration: 5000,
      });
      return;
    }
    const writes = planWeekShopping(recipes, this.kitchen.inPantry(), shopping);
    if (writes.length === 0) {
      this.toasts.show({
        kind: 'info',
        title: 'Ya tienes todo lo de la semana',
        text: 'Lo que falta ya está en tu despensa o en la compra.',
        duration: 5000,
      });
      return;
    }
    Promise.all(writes.map((w) => this.pantryRepo.writeShopping(w))).catch(() =>
      this.toasts.show({
        kind: 'error',
        title: 'No se pudo completar la compra',
        text: 'Comprueba la conexión e inténtalo de nuevo.',
        duration: 6000,
      }),
    );
    this.toasts.show({
      kind: 'info',
      title:
        writes.length === 1
          ? '1 ingrediente añadido a la compra'
          : `${writes.length} ingredientes añadidos a la compra`,
      duration: 6000,
      action: {
        label: 'Ver la compra',
        run: () => void this.router.navigateByUrl(`${this.base}/despensa/compra`),
      },
    });
  }

  private viewOf(key: string, slot: Slot | undefined): SlotView {
    if (isProposal(slot)) {
      return { kind: 'proposal', proposal: slot.proposal, preparing: this.preparing().has(key) };
    }
    const recipe = this.byId().get(recipeIdOf(slot) ?? '');
    // Una receta borrada que aún no se ha quitado del plan cuenta como hueco libre.
    return recipe ? { kind: 'recipe', recipe } : { kind: 'empty' };
  }

  private async context(): Promise<GenerationContext> {
    return {
      preferences: this.prefs.preferences(),
      pantry: this.kitchen.pantryNames(),
      ...(await this.recipesRepo.history()),
    };
  }

  private setPreparing(key: string, on: boolean): void {
    this.preparing.update((set) => {
      const next = new Set(set);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  /** Como en el resto de la app: sin conexión se aplica en local y no se espera. */
  private write(weekId: string, slots: Record<string, Slot | null>, title: string): void {
    this.plans.setSlots(weekId, slots).catch(() =>
      this.toasts.show({
        kind: 'error',
        title,
        text: 'Comprueba la conexión e inténtalo de nuevo.',
        duration: 6000,
      }),
    );
  }

  private showAiError(title: string, error: unknown): void {
    if (error instanceof RecipeAiError && error.kind === 'cancelled') return;
    this.toasts.show({
      kind: 'error',
      title,
      text: error instanceof RecipeAiError ? error.message : 'Vuelve a intentarlo.',
      duration: 8000,
    });
  }
}
