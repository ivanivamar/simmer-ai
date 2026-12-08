import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FakePantry } from '../../../testing/fake-pantry';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { KitchenStore } from '../pantry/kitchen-store';
import { ShoppingPage } from './shopping-page';

describe('ShoppingPage', () => {
  let repo: FakePantry;
  let recipeId: string;

  async function render() {
    repo = new FakePantry();
    const recipes = new FakeRecipes();
    recipeId = await recipes.create(SAMPLE_RECIPE, 'algo con pollo');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        KitchenStore,
        { provide: PantryRepository, useValue: repo },
        { provide: RecipesRepository, useValue: recipes },
        {
          provide: RecipeAi,
          useValue: { categorize: vi.fn(() => new Promise<never>(() => undefined)) },
        },
      ],
    });
    const fixture = TestBed.createComponent(ShoppingPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const rows = (selector: string) =>
      [...el.querySelectorAll(`${selector} .row`)].map((r) =>
        [...r.querySelectorAll('.name, .source, .amount')].map((c) => c.textContent?.trim()),
      );
    return { fixture, el, rows };
  }

  it('sin nada que comprar enseña el estado vacío', async () => {
    const { el } = await render();
    expect(el.querySelector('h2')?.textContent).toBe('No hay nada que comprar');
    expect(el.querySelector('.count')?.textContent).toBe('Nada por comprar');
  });

  it('enseña la receta de la que viene cada cosa y su cantidad', async () => {
    const { fixture, rows } = await render();
    const kitchen = TestBed.inject(KitchenStore);
    kitchen.addToShopping({ name: 'Leche de coco', quantity: 200, unit: 'ml', recipeId });
    kitchen.addToShopping({ name: 'Pan', quantity: null, unit: null });
    await fixture.whenStable();
    expect(rows('[aria-label="Por comprar"]')).toEqual([
      ['Leche de coco', SAMPLE_RECIPE.title, '200 ml'],
      ['Pan'],
    ]);
  });

  it('marca lo comprado, lo pasa a la despensa y quita artículos', async () => {
    const { fixture, el, rows } = await render();
    const kitchen = TestBed.inject(KitchenStore);
    kitchen.addToShopping({ name: 'Pan', quantity: null, unit: null });
    kitchen.addToShopping({ name: 'Huevos', quantity: 6, unit: 'ud' });
    kitchen.addToShopping({ name: 'Sal', quantity: null, unit: null });
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('.toggle')!.click();
    await fixture.whenStable();
    expect(el.querySelector('#en-el-carro')?.textContent).toBe('En el carro · 1');
    expect(rows('.cart')).toEqual([['Pan']]);
    expect(el.querySelector('.cart .toggle')?.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('.count')?.textContent).toBe('2 por comprar');

    el.querySelector<HTMLButtonElement>('[aria-label="Quitar Sal de la lista"]')!.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.stash')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.cart')).toBeNull();
    expect(rows('[aria-label="Por comprar"]').map((r) => r[0])).toEqual(['Huevos']);
    expect(repo.pantry().map((i) => i.name)).toEqual(['Pan']);
  });
});
