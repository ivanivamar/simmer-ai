import { TestBed } from '@angular/core/testing';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { RecipeView } from './recipe-view';

describe('RecipeView', () => {
  async function render(rating: -1 | 0 | 1 | null = null) {
    const fixture = TestBed.createComponent(RecipeView);
    fixture.componentRef.setInput('recipe', SAMPLE_RECIPE);
    fixture.componentRef.setInput('rating', rating);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('muestra título, datos, ingredientes y pasos', async () => {
    const { el } = await render();
    expect(el.querySelector('h1')?.textContent).toBe('Pollo al curry con arroz basmati');
    expect(el.querySelector('.meta')?.textContent).toBe('India · 35 min · Fácil');
    expect(el.querySelectorAll('.ingredients li').length).toBe(4);
    expect(el.querySelectorAll('.card').length).toBe(3);
    const cards = el.querySelectorAll('.card');
    expect(cards[0].querySelector('.minutes')).toBeNull();
    expect(cards[1].querySelector('.minutes')?.textContent).toBe('6 min');
  });

  it('recalcula las cantidades al cambiar las raciones', async () => {
    const { fixture, el } = await render();
    const amounts = () => [...el.querySelectorAll('.amount')].map((a) => a.textContent);
    expect(amounts().slice(0, 2)).toEqual(['400 g', '200 g']);
    el.querySelector<HTMLButtonElement>('.more')!.click();
    el.querySelector<HTMLButtonElement>('[aria-label="Más raciones"]')!.click();
    await fixture.whenStable();
    expect(amounts()).toEqual(['600 g', '300 g', '300 ml', '3 cdas', '1,5', 'Al gusto']);
    expect(el.querySelector('output')?.textContent).toBe('3 raciones');
  });

  it('marca el paso elegido', async () => {
    const { fixture, el } = await render();
    const dots = el.querySelectorAll<HTMLButtonElement>('.dot');
    expect(dots[0].getAttribute('aria-selected')).toBe('true');
    dots[2].click();
    await fixture.whenStable();
    expect(dots[2].getAttribute('aria-selected')).toBe('true');
    expect(dots[0].getAttribute('aria-selected')).toBe('false');
  });

  it('despliega la lista de ingredientes en el sitio y la vuelve a plegar', async () => {
    const { fixture, el } = await render();
    const more = el.querySelector<HTMLButtonElement>('.more')!;
    expect(more.textContent?.trim()).toBe('Ver los 6 ingredientes');
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.ingredients li').length).toBe(6);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(more.textContent?.trim()).toBe('Ver menos');
    more.click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.ingredients li').length).toBe(4);
  });

  it('solo muestra la valoración si se le pasa una', async () => {
    expect((await render()).el.querySelector('.rating')).toBeNull();
    expect((await render(0)).el.querySelector('.rating')).not.toBeNull();
  });

  it('emite la valoración pulsada y la quita al pulsarla otra vez', async () => {
    const { fixture, el } = await render(1);
    const rated: number[] = [];
    fixture.componentInstance.rate.subscribe((r) => rated.push(r));
    const up = el.querySelector<HTMLButtonElement>('[aria-label="Me gustó"]')!;
    const down = el.querySelector<HTMLButtonElement>('[aria-label="No me gustó"]')!;
    expect(up.getAttribute('aria-pressed')).toBe('true');
    up.click();
    down.click();
    expect(rated).toEqual([0, -1]);
  });
});
