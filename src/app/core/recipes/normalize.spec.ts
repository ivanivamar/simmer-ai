import { normalizeText, searchTextOf } from './normalize';

describe('normalizeText', () => {
  it('quita tildes, mayúsculas y espacios de más', () => {
    expect(normalizeText('  Pollo   al CURRY con piñones ')).toBe('pollo al curry con pinones');
  });

  it('reúne título, cocina e ingredientes para buscar', () => {
    expect(
      searchTextOf({ title: 'Tortilla', cuisine: 'Española', ingredients: [{ name: 'Huevos' }] }),
    ).toBe('tortilla espanola huevos');
  });
});
