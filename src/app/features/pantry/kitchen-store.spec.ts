import { TestBed } from '@angular/core/testing';
import { FakePantry } from '../../../testing/fake-pantry';
import { RecipeAi } from '../../core/ai/recipe-ai';
import type { Category } from '../../core/pantry/pantry';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { ToastService } from '../../shared/toast/toast-service';
import { KitchenStore } from './kitchen-store';

describe('KitchenStore', () => {
  let store: KitchenStore;
  let repo: FakePantry;
  let toasts: ToastService;
  let categorize: ReturnType<typeof vi.fn<(names: string[]) => Promise<Category[]>>>;

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    repo = new FakePantry();
    categorize = vi.fn(async (names: string[]) => names.map(() => 'dry' as const));
    TestBed.configureTestingModule({
      providers: [
        KitchenStore,
        { provide: PantryRepository, useValue: repo },
        { provide: RecipeAi, useValue: { categorize } },
      ],
    });
    store = TestBed.inject(KitchenStore);
    toasts = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  it('añade a la despensa y avisa si ya estaba', async () => {
    expect(store.addToPantry('arroz')).toBe(true);
    await settle();
    expect(store.pantry()?.map((i) => i.name)).toEqual(['Arroz']);
    expect(store.addToPantry('Arroz ')).toBe(false);
    expect(toasts.current()?.title).toBe('Ya está en tu despensa');
    expect(store.pantry()).toHaveLength(1);
  });

  it('clasifica de una vez lo que se añade seguido', async () => {
    vi.useFakeTimers();
    store.addToPantry('Arroz');
    store.addToPantry('Sal');
    await vi.advanceTimersByTimeAsync(0);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(800);
    expect(categorize).toHaveBeenCalledTimes(1);
    expect(categorize).toHaveBeenCalledWith(['Arroz', 'Sal']);
    TestBed.tick();
    expect(store.pantry()?.map((i) => i.category)).toEqual(['dry', 'dry']);
  });

  it('si la clasificación falla, la reintenta al volver la conexión', async () => {
    vi.useFakeTimers();
    categorize.mockRejectedValueOnce(new Error('offline'));
    store.addToPantry('Arroz');
    await vi.advanceTimersByTimeAsync(0);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(800);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(2000);
    expect(categorize).toHaveBeenCalledTimes(1);
    expect(store.pantry()?.[0].category).toBeNull();

    globalThis.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(categorize).toHaveBeenCalledTimes(2);
    expect(store.pantry()?.[0].category).toBe('dry');
  });

  it('quita de la despensa con opción de deshacer', async () => {
    await repo.addToPantry([{ name: 'Sal', category: 'basics' }]);
    store.removeFromPantry(store.pantry()![0]);
    await settle();
    expect(store.pantry()).toEqual([]);
    expect(toasts.current()?.title).toBe('Sal quitado de la despensa');
    toasts.current()!.action!.run();
    await settle();
    expect(store.pantry()).toMatchObject([{ name: 'Sal', category: 'basics' }]);
  });

  it('lo que se acaba pasa de la despensa a la compra', async () => {
    await repo.addToPantry([{ name: 'Leche', category: 'fridge' }]);
    store.pantryToShopping(store.pantry()![0]);
    await settle();
    expect(store.pantry()).toEqual([]);
    expect(store.shopping()).toMatchObject([{ name: 'Leche', checked: false }]);
    expect(store.inShopping().has('leche')).toBe(true);
    expect(store.pendingCount()).toBe(1);
    expect(toasts.current()?.title).toBe('Leche pasa a la compra');
  });

  it('fusiona en la compra el mismo ingrediente de dos recetas', async () => {
    store.addToShopping({ name: 'Tomate', quantity: 2, unit: 'ud', recipeId: 'r1' });
    await settle();
    store.addToShopping({ name: 'tomates', quantity: 1, unit: 'ud', recipeId: 'r2' });
    await settle();
    expect(store.shopping()).toMatchObject([
      { name: 'Tomate', quantity: 3, sourceRecipeIds: ['r1', 'r2'] },
    ]);
    expect(store.addToShopping({ name: '  ', quantity: null, unit: null })).toBe(false);
  });

  it('pasa lo del carro a la despensa sin repetir lo que ya hay', async () => {
    await repo.addToPantry([{ name: 'Arroz' }]);
    store.addToShopping({ name: 'Arroz', quantity: null, unit: null });
    store.addToShopping({ name: 'Leche de coco', quantity: 200, unit: 'ml' });
    store.addToShopping({ name: 'Pollo', quantity: 400, unit: 'g' });
    await settle();
    const [arroz, coco] = store.shopping()!;
    store.toggle(arroz);
    store.toggle(coco);
    await settle();
    expect(store.pendingCount()).toBe(1);

    store.stash();
    await settle();
    expect(store.shopping()?.map((i) => i.name)).toEqual(['Pollo']);
    expect(store.pantry()?.map((i) => i.name)).toEqual(['Arroz', 'Leche de coco']);
    expect(toasts.current()?.title).toBe('2 cosas pasan a tu despensa');
  });

  it('avisa si una escritura falla', async () => {
    vi.spyOn(repo, 'removeFromShopping').mockRejectedValue(new Error('denied'));
    store.addToShopping({ name: 'Pan', quantity: null, unit: null });
    await settle();
    store.removeFromShopping(store.shopping()![0]);
    await settle();
    expect(toasts.current()).toMatchObject({ kind: 'error', title: 'No se pudo quitar' });
  });
});
