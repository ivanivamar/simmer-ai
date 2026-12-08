import { ingredientKey, normalizeText, searchTextOf } from './normalize';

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

describe('ingredientKey', () => {
  it('reconoce el mismo ingrediente en singular y en plural', () => {
    expect(ingredientKey('Tomates')).toBe(ingredientKey('tomate'));
    expect(ingredientKey('Limones')).toBe(ingredientKey('limón'));
    expect(ingredientKey('Nueces')).toBe(ingredientKey('nuez'));
    expect(ingredientKey('Dientes de ajo')).toBe(ingredientKey('diente de ajo'));
    expect(ingredientKey('Pechugas de pollo')).toBe('pechuga de pollo');
  });

  it('quita tildes, mayúsculas y signos', () => {
    expect(ingredientKey('Pimentón (dulce)')).toBe('pimenton dulce');
  });

  it('distingue ingredientes distintos', () => {
    expect(ingredientKey('Leche de coco')).not.toBe(ingredientKey('Leche'));
    expect(ingredientKey('Sal')).toBe('sal');
  });
});
