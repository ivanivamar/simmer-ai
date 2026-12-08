import { computed, DestroyRef, effect, inject, Service } from '@angular/core';
import { RecipeAi } from '../../core/ai/recipe-ai';
import {
  type Category,
  type PantryItem,
  pantryKeys,
  planShoppingAdd,
  type ShoppingItem,
  type ShoppingRequest,
} from '../../core/pantry/pantry';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { ingredientKey } from '../../core/recipes/normalize';
import { ToastService } from '../../shared/toast/toast-service';

/** Espera tras el último alta antes de clasificar, para agrupar varias en una llamada. */
const CATEGORIZE_DELAY_MS = 800;

/**
 * Despensa y compra para toda la sesión: las listas en tiempo real, lo que
 * hay en casa para marcar las recetas y las acciones de las dos pantallas.
 * También pide a la IA la categoría de lo que se añade sin ella.
 */
@Service({ autoProvided: false })
export class KitchenStore {
  private readonly repo = inject(PantryRepository);
  private readonly ai = inject(RecipeAi);
  private readonly toasts = inject(ToastService);

  /** null mientras cargan. */
  readonly pantry = this.repo.watchPantry();
  readonly shopping = this.repo.watchShopping();

  /** Claves de lo que hay en casa. */
  readonly inPantry = computed(() => pantryKeys(this.pantry() ?? []));
  /** Claves de lo que está en la lista sin comprar todavía. */
  readonly inShopping = computed(
    () => new Set((this.shopping() ?? []).filter((i) => !i.checked).map((i) => i.nameKey)),
  );
  readonly pendingCount = computed(() => (this.shopping() ?? []).filter((i) => !i.checked).length);
  /** Nombres de la despensa para el contexto de la IA. */
  readonly pantryNames = computed(() => (this.pantry() ?? []).map((i) => i.name));

  private categorizing = new Set<string>();
  private failed = new Set<string>();
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const pending = (this.pantry() ?? []).filter(
        (i) => i.category === null && !this.categorizing.has(i.id) && !this.failed.has(i.id),
      );
      clearTimeout(this.timer);
      if (pending.length > 0) {
        this.timer = setTimeout(() => void this.categorize(pending), CATEGORIZE_DELAY_MS);
      }
    });
    // Lo que no se pudo clasificar sin conexión se intenta otra vez al volver.
    const retry = () => {
      this.failed.clear();
      this.recheck();
    };
    globalThis.addEventListener?.('online', retry);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      globalThis.removeEventListener?.('online', retry);
    });
  }

  /** Añade un ingrediente a la despensa si no estaba ya. Devuelve si lo ha añadido. */
  addToPantry(name: string): boolean {
    const key = ingredientKey(name);
    if (!key) return false;
    if (this.inPantry().has(key)) {
      this.toasts.show({ kind: 'info', title: 'Ya está en tu despensa', duration: 3000 });
      return false;
    }
    this.watch(this.repo.addToPantry([{ name }]), 'No se pudo añadir');
    return true;
  }

  /** Quita un ingrediente de la despensa, con la opción de deshacerlo. */
  removeFromPantry(item: PantryItem, title = `${item.name} quitado de la despensa`): void {
    this.watch(this.repo.removeFromPantry(item.id), 'No se pudo quitar');
    this.toasts.show({
      kind: 'info',
      title,
      duration: 5000,
      action: {
        label: 'Deshacer',
        run: () =>
          this.watch(
            this.repo.addToPantry([{ name: item.name, category: item.category }]),
            'No se pudo deshacer',
          ),
      },
    });
  }

  /** Se ha acabado: pasa de la despensa a la compra. */
  pantryToShopping(item: PantryItem): void {
    this.write({ name: item.name, quantity: null, unit: null });
    this.removeFromPantry(item, `${item.name} pasa a la compra`);
  }

  /** Añade algo a la compra, fusionándolo con lo que ya haya del mismo ingrediente. */
  addToShopping(request: ShoppingRequest): boolean {
    if (!ingredientKey(request.name)) return false;
    this.write(request);
    return true;
  }

  toggle(item: ShoppingItem): void {
    this.watch(this.repo.setChecked(item.id, !item.checked), 'No se pudo marcar');
  }

  removeFromShopping(item: ShoppingItem): void {
    this.watch(this.repo.removeFromShopping(item.id), 'No se pudo quitar');
  }

  /** Lo que está en el carro pasa a la despensa y sale de la lista. */
  stash(): void {
    const bought = (this.shopping() ?? []).filter((i) => i.checked);
    if (bought.length === 0) return;
    this.watch(this.repo.stash(bought, this.pantry() ?? []), 'No se pudo pasar a la despensa');
    this.toasts.show({
      kind: 'info',
      title:
        bought.length === 1
          ? `${bought[0].name} ya está en tu despensa`
          : `${bought.length} cosas pasan a tu despensa`,
      duration: 4000,
    });
  }

  private write(request: ShoppingRequest): void {
    this.watch(
      this.repo.writeShopping(planShoppingAdd(this.shopping() ?? [], request)),
      'No se pudo añadir a la compra',
    );
  }

  private async categorize(items: PantryItem[]): Promise<void> {
    for (const item of items) this.categorizing.add(item.id);
    try {
      const categories = await this.ai.categorize(items.map((i) => i.name));
      const byId = new Map<string, Category>(items.map((item, i) => [item.id, categories[i]]));
      await this.repo.setCategories(byId);
    } catch {
      // Sin conexión o sin cuota: se queda sin categoría y se reintenta al volver la red.
      for (const item of items) this.failed.add(item.id);
    } finally {
      for (const item of items) this.categorizing.delete(item.id);
    }
  }

  /** Vuelve a mirar si queda algo por clasificar (la lista no ha cambiado). */
  private recheck(): void {
    const pending = (this.pantry() ?? []).filter(
      (i) => i.category === null && !this.categorizing.has(i.id),
    );
    if (pending.length > 0) void this.categorize(pending);
  }

  private watch(write: Promise<void>, title: string): void {
    write.catch(() =>
      this.toasts.show({
        kind: 'error',
        title,
        text: 'Comprueba la conexión e inténtalo de nuevo.',
        duration: 6000,
      }),
    );
  }
}
