import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FakePantry } from '../../../testing/fake-pantry';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipeAi } from '../../core/ai/recipe-ai';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { KitchenStore } from './kitchen-store';
import { PantryPage } from './pantry-page';

describe('PantryPage', () => {
  let repo: FakePantry;

  async function render() {
    repo = new FakePantry();
    const recipes = new FakeRecipes();
    await recipes.create(SAMPLE_RECIPE, 'algo con pollo');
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
    const fixture = TestBed.createComponent(PantryPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.textContent?.trim().endsWith(text) || b.getAttribute('aria-label') === text,
      )!;
    const names = () => [...el.querySelectorAll('.list .name')].map((n) => n.textContent?.trim());
    return { fixture, el, button, names };
  }

  it('con la despensa vacía ofrece los básicos con un toque', async () => {
    const { fixture, el, button, names } = await render();
    expect(el.querySelector('h2')?.textContent).toBe('Tu despensa está vacía');
    button('Arroz').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Arroz']);
    expect(el.querySelector('.count')?.textContent).toBe('1 ingrediente');
  });

  it('añade a mano y sugiere ingredientes de tus recetas', async () => {
    const { fixture, el, names } = await render();
    const options = [...el.querySelectorAll('datalist option')].map((o) => o.getAttribute('value'));
    expect(options).toContain('Leche de coco');
    const input = el.querySelector<HTMLInputElement>('app-add-field input')!;
    input.value = 'Cebolla';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(names()).toEqual(['Cebolla']);
    expect(el.querySelector('.list')?.textContent).toContain('Sin categoría');
  });

  it('filtra por categoría', async () => {
    const { fixture, button, names } = await render();
    await repo.addToPantry([
      { name: 'Arroz', category: 'dry' },
      { name: 'Sal', category: 'basics' },
    ]);
    await fixture.whenStable();
    button('Básicos').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Sal']);
    button('Verduras y frutas').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.none')?.textContent).toContain(
      'No hay ingredientes en esta categoría',
    );
    button('Todo').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Arroz', 'Sal']);
  });

  it('al tocar una fila enseña los botones de comprar y quitar', async () => {
    const { fixture, button, names } = await render();
    await repo.addToPantry([{ name: 'Leche', category: 'fridge' }, { name: 'Sal' }]);
    await fixture.whenStable();
    const row = button('LecheNevera');
    expect(row.getAttribute('aria-expanded')).toBe('false');
    row.click();
    await fixture.whenStable();
    expect(row.getAttribute('aria-expanded')).toBe('true');
    button('Mandar Leche a la compra').click();
    await fixture.whenStable();
    expect(names()).toEqual(['Sal']);
    expect(repo.shopping()).toMatchObject([{ name: 'Leche' }]);
  });
});
