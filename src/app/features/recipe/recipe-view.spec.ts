import { TestBed } from '@angular/core/testing';
import { SAMPLE_RECIPE } from '../dev/sample-recipe';
import { RecipeView } from './recipe-view';

describe('RecipeView', () => {
  async function render() {
    const fixture = TestBed.createComponent(RecipeView);
    fixture.componentRef.setInput('recipe', SAMPLE_RECIPE);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('muestra título, datos, ingredientes y pasos', async () => {
    const { el } = await render();
    expect(el.querySelector('h1')?.textContent).toBe('Pollo al curry con arroz basmati');
    expect(el.querySelector('.meta')?.textContent).toBe('India · 35 min · Fácil');
    expect(el.querySelectorAll('.ingredients li').length).toBe(6);
    expect(el.querySelectorAll('.card').length).toBe(3);
    const cards = el.querySelectorAll('.card');
    expect(cards[0].querySelector('.minutes')).toBeNull();
    expect(cards[1].querySelector('.minutes')?.textContent).toBe('6 min');
  });

  it('recalcula las cantidades al cambiar las raciones', async () => {
    const { fixture, el } = await render();
    const amounts = () => [...el.querySelectorAll('.amount')].map((a) => a.textContent);
    expect(amounts().slice(0, 2)).toEqual(['400 g', '200 g']);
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
});
