import { SAMPLE_RECIPE } from '../../features/dev/sample-recipe';
import type { ShoppingItem } from '../pantry/pantry';
import { planFrom, planWeekShopping, slotFrom } from './plan';

const item = (patch: Partial<ShoppingItem>): ShoppingItem => ({
  id: 's1',
  name: 'Pechuga de pollo',
  nameKey: 'pechuga de pollo',
  quantity: 100,
  unit: 'g',
  checked: false,
  sourceRecipeIds: [],
  createdAt: null,
  ...patch,
});

describe('plan semanal', () => {
  it('lee huecos con receta o con propuesta y descarta lo que no encaja', () => {
    expect(slotFrom({ recipeId: 'r1' })).toEqual({ recipeId: 'r1' });
    expect(slotFrom({ proposal: { title: 'Lentejas' } })).toEqual({
      proposal: { title: 'Lentejas', description: '', cuisine: '' },
    });
    expect(slotFrom({ recipeId: '' })).toBeNull();
    expect(slotFrom('r1')).toBeNull();
    expect(
      planFrom('2026-W46', {
        slots: { '2026-11-12_dinner': { recipeId: 'r1' }, rara: { recipeId: 'r2' } },
      }).slots,
    ).toEqual({ '2026-11-12_dinner': { recipeId: 'r1' } });
  });

  describe('compra de la semana', () => {
    const pantry = new Set(['arroz', 'sal', 'cebolla', 'curry en polvo']);

    it('añade lo que falta y suma el mismo ingrediente de varias recetas', () => {
      const writes = planWeekShopping(
        [
          { id: 'r1', recipe: SAMPLE_RECIPE },
          { id: 'r2', recipe: SAMPLE_RECIPE },
        ],
        pantry,
        [],
      );
      expect(writes).toEqual([
        {
          kind: 'create',
          item: expect.objectContaining({
            name: 'Pechuga de pollo',
            quantity: 800,
            unit: 'g',
            sourceRecipeIds: ['r1', 'r2'],
          }),
        },
        {
          kind: 'create',
          item: expect.objectContaining({ name: 'Leche de coco', quantity: 400, unit: 'ml' }),
        },
      ]);
    });

    it('se fusiona con lo que ya está en la lista', () => {
      const writes = planWeekShopping([{ id: 'r1', recipe: SAMPLE_RECIPE }], pantry, [item({})]);
      expect(writes[0]).toEqual({
        kind: 'update',
        id: 's1',
        patch: { quantity: 500, sourceRecipeIds: ['r1'] },
      });
    });

    it('no duplica lo que ya se añadió por esa receta', () => {
      const list = [
        item({ sourceRecipeIds: ['r1'] }),
        item({
          id: 's2',
          name: 'Leche de coco',
          nameKey: 'leche de coco',
          sourceRecipeIds: ['r1'],
        }),
      ];
      expect(planWeekShopping([{ id: 'r1', recipe: SAMPLE_RECIPE }], pantry, list)).toEqual([]);
    });
  });
});
