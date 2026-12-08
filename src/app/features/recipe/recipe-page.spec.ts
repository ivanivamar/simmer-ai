import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeRecipes } from '../../../testing/fake-recipes';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ConfirmService } from '../../shared/confirm/confirm-service';
import { ToastService } from '../../shared/toast/toast-service';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { RecipePage } from './recipe-page';

describe('RecipePage', () => {
  let recipes: FakeRecipes;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render() {
    recipes = new FakeRecipes();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: RecipesRepository, useValue: recipes }],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const id = await recipes.create(SAMPLE_RECIPE, 'algo con pollo');
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      el.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
    return { fixture, el, id, button };
  }

  it('marca y desmarca la receta como favorita', async () => {
    const { fixture, id, button } = await render();
    expect(button('Añadir a favoritas').getAttribute('aria-pressed')).toBe('false');
    button('Añadir a favoritas').click();
    await fixture.whenStable();
    expect(recipes.update).toHaveBeenCalledWith(id, { favorite: true });
    expect(button('Quitar de favoritas').getAttribute('aria-pressed')).toBe('true');
  });

  it('guarda la valoración', async () => {
    const { fixture, id, button } = await render();
    button('No me gustó').click();
    await fixture.whenStable();
    expect(recipes.update).toHaveBeenCalledWith(id, { rating: -1 });
    expect(button('No me gustó').getAttribute('aria-pressed')).toBe('true');
  });

  it('elimina la receta tras confirmar y vuelve a la lista', async () => {
    const { fixture, el, id, button } = await render();
    button('Más opciones').click();
    await fixture.whenStable();
    const item = el.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    expect(item.textContent?.trim()).toBe('Eliminar la receta');
    item.click();
    await fixture.whenStable();

    const confirm = TestBed.inject(ConfirmService);
    expect(confirm.pending()?.title).toBe('¿Eliminar esta receta?');
    expect(el.querySelector('[role="menu"]')).toBeNull();
    confirm.answer(true);
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/recetas');
    expect(recipes.remove).toHaveBeenCalledWith(id);
    expect(TestBed.inject(ToastService).current()?.title).toBe('Receta eliminada');
  });

  it('no elimina nada si se cancela', async () => {
    const { fixture, el, button } = await render();
    button('Más opciones').click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    await fixture.whenStable();
    TestBed.inject(ConfirmService).answer(false);
    await fixture.whenStable();
    expect(recipes.remove).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
