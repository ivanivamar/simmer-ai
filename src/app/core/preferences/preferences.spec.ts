import {
  addCustomCuisine,
  clampServings,
  DEFAULT_PREFERENCES,
  fromStored,
  toggleCuisine,
} from './preferences';

describe('preferencias', () => {
  it('rellena con valores por defecto lo que no está guardado', () => {
    expect(fromStored(undefined)).toEqual(DEFAULT_PREFERENCES);
    expect(fromStored({ skillLevel: 'advanced', servings: 40 })).toEqual({
      ...DEFAULT_PREFERENCES,
      skillLevel: 'advanced',
      servings: 12,
    });
  });

  it('mantiene las raciones entre 1 y 12', () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(3)).toBe(3);
    expect(clampServings(13)).toBe(12);
  });

  it('marca y desmarca una cocina', () => {
    expect(toggleCuisine(['Española'], 'India')).toEqual(['Española', 'India']);
    expect(toggleCuisine(['Española', 'India'], 'Española')).toEqual(['India']);
  });

  describe('añadir una cocina propia', () => {
    it('la añade con mayúscula inicial y la marca', () => {
      const prefs = addCustomCuisine(DEFAULT_PREFERENCES, '  coreana  ');
      expect(prefs.customCuisines).toEqual(['Coreana']);
      expect(prefs.cuisines).toEqual(['Coreana']);
    });

    it('ignora nombres vacíos', () => {
      expect(addCustomCuisine(DEFAULT_PREFERENCES, '   ')).toBe(DEFAULT_PREFERENCES);
    });

    it('no duplica una cocina que ya existe, aunque cambien tildes o mayúsculas', () => {
      const prefs = addCustomCuisine(DEFAULT_PREFERENCES, 'espanola');
      expect(prefs.customCuisines).toEqual([]);
      expect(prefs.cuisines).toEqual(['Española']);
    });
  });
});
