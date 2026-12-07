import { formatQuantity, scaleQuantity } from './quantities';

describe('cantidades', () => {
  it('escala a otras raciones', () => {
    expect(scaleQuantity(400, 2, 3)).toBe(600);
    expect(scaleQuantity(null, 2, 3)).toBeNull();
  });

  it.each([
    [400, 'g', '400 g'],
    [612, 'g', '610 g'],
    [12.4, 'ml', '12 ml'],
    [1.3, 'kg', '1,5 kg'],
    [0.1, 'l', '0,5 l'],
    [2, 'cda', '2 cdas'],
    [1, 'cdta', '1 cdta'],
    [1, 'pizca', '1 pizca'],
    [1.5, 'ud', '1,5'],
    [3, null, '3'],
    [null, null, 'Al gusto'],
  ] as const)('%s %s → %s', (quantity, unit, text) => {
    expect(formatQuantity(quantity, unit)).toBe(text);
  });
});
