import { buildCategorizePrompt, CATEGORIZE_INSTRUCTION, parseCategories } from './categorize';
import { InvalidAiResponse } from './parse-response';

describe('categorize', () => {
  it('numera los ingredientes en el prompt', () => {
    expect(buildCategorizePrompt(['Arroz', 'Sal'])).toBe('Ingredientes:\n1. Arroz\n2. Sal');
  });

  it('explica todas las categorías', () => {
    for (const value of ['produce', 'dry', 'spices', 'fridge', 'basics']) {
      expect(CATEGORIZE_INSTRUCTION).toContain(`- ${value}:`);
    }
  });

  it('lee una categoría por ingrediente', () => {
    expect(parseCategories('{"categories":["dry","basics"]}', 2)).toEqual(['dry', 'basics']);
  });

  it('rechaza respuestas incompletas o con categorías inventadas', () => {
    expect(() => parseCategories('{"categories":["dry"]}', 2)).toThrow(InvalidAiResponse);
    expect(() => parseCategories('{"categories":["dry","postres"]}', 2)).toThrow(InvalidAiResponse);
    expect(() => parseCategories('no', 1)).toThrow(InvalidAiResponse);
  });
});
