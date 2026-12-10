import { Component, computed, signal, type Signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RecipeAiError } from '../../core/ai/ai-errors';
import { readProgress } from '../../core/ai/progress';
import { RecipeAi, type GenerateRecipeCall, type RefineRecipeCall } from '../../core/ai/recipe-ai';
import { AuthService } from '../../core/auth/auth-service';
import { AREA_BASE } from '../../core/layout/area-base';
import { fromStored, type Preferences } from '../../core/preferences/preferences';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { type AiResponse, type Recipe, recipeOf } from '../../core/recipes/recipe';
import {
  type Category,
  cleanName,
  type PantryItem,
  type ShoppingItem,
  type ShoppingWrite,
} from '../../core/pantry/pantry';
import { type NewPantryItem, PantryRepository } from '../../core/pantry/pantry-repository';
import { ingredientKey, searchTextOf } from '../../core/recipes/normalize';
import {
  RecipesRepository,
  type RecipePatch,
  type RecipeState,
} from '../../core/recipes/recipes-repository';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { ConfirmHost } from '../../shared/confirm/confirm-host';
import { ToastHost } from '../../shared/toast/toast-host';
import { GenerationStore } from '../generate/generation-store';
import { KitchenStore } from '../pantry/kitchen-store';
import { SAMPLE_RECIPE } from './sample-recipe';
import {
  planFrom,
  recipeIdOf,
  type Proposal,
  type Slot,
  type WeekPlan,
} from '../../core/planner/plan';
import { PlansRepository } from '../../core/planner/plans-repository';
import { PlannerStore } from '../planner/planner-store';
import type { ProposeMenuCall } from '../../core/ai/recipe-ai';

/**
 * Zona de desarrollo (/dev/app): las mismas pantallas que la app, con sesión,
 * datos e IA ficticios en memoria. Sirve para verlas sin iniciar sesión ni
 * gastar peticiones. Escribe «error» en la petición para simular un fallo y
 * algo corto (menos de 12 letras) para que Simmer pregunte.
 */
class DevAuth {
  private readonly current = signal({
    uid: 'dev',
    email: 'prueba@example.com',
    displayName: 'Iván Prueba',
  });
  readonly user = this.current.asReadonly();
  readonly isOwner = computed(() => true);
  readonly ready = Promise.resolve();
  signInWithGoogle = async () => undefined;
  signOut = async () => undefined;
}

class DevPreferences {
  private readonly current = signal<Preferences>(fromStored(undefined));
  readonly preferences = this.current.asReadonly();
  async save(preferences: Preferences) {
    this.current.set(preferences);
  }
}

class DevRecipes {
  private readonly list = signal<StoredRecipe[]>([]);
  private created = 0;

  async create(recipe: Recipe, prompt: string): Promise<string> {
    const id = `dev-${++this.created}`;
    const now = new Date();
    this.list.update((l) => [
      {
        ...recipe,
        id,
        prompt,
        paramsUsed: {},
        searchText: searchTextOf(recipe),
        rating: 0,
        favorite: false,
        cookedAt: [],
        lastChange: null,
        createdAt: now,
        updatedAt: now,
      },
      ...l,
    ]);
    return id;
  }

  watch(id: string) {
    return computed<RecipeState>(() => {
      const recipe = this.list().find((r) => r.id === id);
      return recipe ? { status: 'ready', recipe } : { status: 'missing' };
    });
  }

  watchAll() {
    return this.list.asReadonly();
  }

  async update(id: string, patch: RecipePatch) {
    this.list.update((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async applyChange(id: string, previous: Recipe, next: Recipe, request: string) {
    const lastChange = { request, at: new Date(), previous: recipeOf(previous) };
    this.list.update((l) =>
      l.map((r) =>
        r.id === id ? { ...r, ...recipeOf(next), searchText: searchTextOf(next), lastChange } : r,
      ),
    );
  }

  async undoChange(id: string, previous: Recipe) {
    this.list.update((l) =>
      l.map((r) =>
        r.id === id
          ? { ...r, ...recipeOf(previous), searchText: searchTextOf(previous), lastChange: null }
          : r,
      ),
    );
  }

  async clearChange(id: string) {
    this.list.update((l) => l.map((r) => (r.id === id ? { ...r, lastChange: null } : r)));
  }

  async remove(id: string) {
    this.list.update((l) => l.filter((r) => r.id !== id));
  }

  async history() {
    const list = this.list();
    return {
      recentTitles: list.map((r) => r.title),
      likedTitles: list.filter((r) => r.favorite || r.rating === 1).map((r) => r.title),
      dislikedTitles: list.filter((r) => r.rating === -1).map((r) => r.title),
    };
  }
}

class DevPantry {
  private readonly pantry = signal<PantryItem[]>([]);
  private readonly shopping = signal<ShoppingItem[]>([]);
  private created = 0;

  watchPantry() {
    return computed(() => [...this.pantry()].sort((a, b) => a.nameKey.localeCompare(b.nameKey)));
  }

  watchShopping() {
    return this.shopping.asReadonly();
  }

  async addToPantry(items: NewPantryItem[]) {
    const now = new Date();
    this.pantry.update((l) => [
      ...l,
      ...items.map((item) => ({
        id: `p-${++this.created}`,
        name: cleanName(item.name),
        nameKey: ingredientKey(item.name),
        category: item.category ?? null,
        createdAt: now,
      })),
    ]);
  }

  async removeFromPantry(id: string) {
    this.pantry.update((l) => l.filter((i) => i.id !== id));
  }

  async setCategories(categories: Map<string, Category>) {
    this.pantry.update((l) =>
      l.map((i) => ({ ...i, category: categories.get(i.id) ?? i.category })),
    );
  }

  async writeShopping(write: ShoppingWrite) {
    if (write.kind === 'create') {
      const item = { ...write.item, id: `s-${++this.created}`, createdAt: new Date() };
      this.shopping.update((l) => [...l, item]);
    } else {
      this.shopping.update((l) => l.map((i) => (i.id === write.id ? { ...i, ...write.patch } : i)));
    }
  }

  async setChecked(id: string, checked: boolean) {
    this.shopping.update((l) => l.map((i) => (i.id === id ? { ...i, checked } : i)));
  }

  async removeFromShopping(id: string) {
    this.shopping.update((l) => l.filter((i) => i.id !== id));
  }

  async stash(bought: ShoppingItem[], pantry: PantryItem[]) {
    const have = new Set(pantry.map((i) => i.nameKey));
    await this.addToPantry(
      bought.filter((i) => !have.has(i.nameKey)).map((i) => ({ name: i.name })),
    );
    const ids = new Set(bought.map((i) => i.id));
    this.shopping.update((l) => l.filter((i) => !ids.has(i.id)));
  }
}

class DevPlans {
  private readonly weeks = signal<Record<string, Record<string, Slot>>>({});

  watchWeek(weekId: Signal<string>): Signal<WeekPlan | null> {
    return computed(() => {
      const id = weekId();
      return planFrom(id, { slots: this.weeks()[id] ?? {} });
    });
  }

  async setSlots(weekId: string, slots: Record<string, Slot | null>) {
    this.weeks.update((weeks) => {
      const week = { ...(weeks[weekId] ?? {}) };
      for (const [key, slot] of Object.entries(slots)) {
        if (slot) week[key] = slot;
        else delete week[key];
      }
      return { ...weeks, [weekId]: week };
    });
  }

  async removeRecipe(recipeId: string) {
    this.weeks.update((weeks) =>
      Object.fromEntries(
        Object.entries(weeks).map(([id, week]) => [
          id,
          Object.fromEntries(Object.entries(week).filter(([, s]) => recipeIdOf(s) !== recipeId)),
        ]),
      ),
    );
  }
}

/** Platos ficticios para el menú de la semana. */
const DEV_DISHES: Proposal[] = [
  {
    title: 'Lentejas estofadas',
    description: 'Con chorizo y verduras, de cuchara.',
    cuisine: 'Española',
  },
  { title: 'Ramen de miso con huevo', description: 'Caldo rápido y fideos.', cuisine: 'Japonesa' },
  {
    title: 'Ensalada tailandesa de ternera',
    description: 'Fresca, con lima y cacahuete.',
    cuisine: 'Tailandesa',
  },
  { title: 'Risotto de setas y parmesano', description: 'Cremoso, sin nata.', cuisine: 'Italiana' },
  {
    title: 'Tacos de pescado con pico de gallo',
    description: 'Pescado blanco rebozado.',
    cuisine: 'Mexicana',
  },
  {
    title: 'Tortilla de patatas jugosa',
    description: 'Con cebolla, poco cuajada.',
    cuisine: 'Española',
  },
  { title: 'Pollo al curry con arroz basmati', description: 'Suave y cremoso.', cuisine: 'India' },
];

/** Clasificación ficticia por palabras clave; lo demás va a «Despensa seca». */
const DEV_CATEGORIES: [RegExp, Category][] = [
  [/sal|aceite|azucar|vinagre/, 'basics'],
  [/leche|huevo|queso|mantequilla|pollo|carne|pescado|yogur|nata|parmesano/, 'fridge'],
  [/curry|comino|pimenton|oregano|canela|pimienta|especia/, 'spices'],
  [/tomate|cebolla|ajo|patata|limon|pimiento|zanahoria|guindilla|lechuga|fruta/, 'produce'],
];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new RecipeAiError('cancelled'));
    });
  });

class DevRecipeAi {
  async generateRecipe(call: GenerateRecipeCall): Promise<AiResponse> {
    // Recetas del menú de la semana: la de ejemplo con el título del plato propuesto.
    if (call.noQuestions) {
      await wait(1500, call.signal);
      const recipe = {
        ...SAMPLE_RECIPE,
        title: call.request.split('. ')[0],
        cuisine: call.options.cuisine ?? SAMPLE_RECIPE.cuisine,
      };
      return { type: 'recipe', recipe };
    }
    if (call.request.toLowerCase().includes('error')) {
      await wait(800, call.signal);
      throw new RecipeAiError('quota');
    }
    if ((call.answers ?? []).length === 0 && call.request.length < 12) {
      await wait(900, call.signal);
      return {
        type: 'question',
        question: { text: '¿Para cuántas personas cocinas?', options: ['1', '2', '4', '6'] },
      };
    }
    const json = JSON.stringify({ type: 'recipe', question: null, recipe: SAMPLE_RECIPE });
    for (let i = 40; i <= json.length; i += 40) {
      await wait(60, call.signal);
      call.onProgress?.(readProgress(json.slice(0, i)));
    }
    return { type: 'recipe', recipe: SAMPLE_RECIPE };
  }

  /** Menú ficticio: los platos de la lista, en orden. */
  async proposeMenu(call: ProposeMenuCall): Promise<Proposal[]> {
    await wait(1200, call.signal);
    return call.slots.map((_, i) => DEV_DISHES[i % DEV_DISHES.length]);
  }

  async categorize(names: string[]): Promise<Category[]> {
    await wait(500);
    return names.map(
      (name) => DEV_CATEGORIES.find(([pattern]) => pattern.test(ingredientKey(name)))?.[1] ?? 'dry',
    );
  }

  /**
   * Cambio ficticio: quita el tercer ingrediente y pone otro en su lugar, sube
   * la cantidad del cuarto, añade uno al final y reescribe el último paso.
   * «error» simula un fallo y algo corto hace preguntar.
   */
  async refineRecipe(call: RefineRecipeCall): Promise<AiResponse> {
    if (call.request.toLowerCase().includes('error')) {
      await wait(800, call.signal);
      throw new RecipeAiError('quota');
    }
    if ((call.answers ?? []).length === 0 && call.request.length < 12) {
      await wait(900, call.signal);
      return {
        type: 'question',
        question: { text: '¿Cuánto picante quieres?', options: ['Poco', 'Medio', 'Mucho'] },
      };
    }
    const recipe = structuredClone(recipeOf(call.recipe));
    const [, , third, fourth] = recipe.ingredients;
    if (third)
      recipe.ingredients[2] = {
        name: 'Tomate triturado',
        quantity: 200,
        unit: 'g',
        inPantry: false,
      };
    if (fourth && fourth.quantity !== null) fourth.quantity += 1;
    recipe.ingredients.push({ name: 'Guindilla fresca', quantity: 1, unit: 'ud', inPantry: false });
    const last = recipe.steps.at(-1);
    if (last) last.text = `${last.text} Añade la guindilla picada al final.`;

    const json = JSON.stringify({ type: 'recipe', question: null, recipe });
    for (let i = 40; i <= json.length; i += 40) {
      await wait(60, call.signal);
      call.onProgress?.(readProgress(json.slice(0, i)));
    }
    return { type: 'recipe', recipe };
  }
}

@Component({
  selector: 'app-dev-area',
  imports: [RouterOutlet, ToastHost, ConfirmHost],
  template: `
    <router-outlet />
    <app-toast-host />
    <app-confirm-host />
  `,
  providers: [
    { provide: AREA_BASE, useValue: '/dev/app' },
    { provide: AuthService, useClass: DevAuth },
    { provide: PreferencesService, useClass: DevPreferences },
    { provide: RecipesRepository, useClass: DevRecipes },
    { provide: RecipeAi, useClass: DevRecipeAi },
    { provide: PantryRepository, useClass: DevPantry },
    { provide: PlansRepository, useClass: DevPlans },
    KitchenStore,
    GenerationStore,
    PlannerStore,
  ],
})
export class DevArea {}
