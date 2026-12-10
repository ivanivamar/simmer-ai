import { DEFAULT_PREFERENCES } from '../preferences/preferences';
import { buildWeekMenuPrompt, parseWeekMenu, proposalRequest } from './week-menu';

describe('menú de la semana', () => {
  it('pide un plato por hueco, nombrando el día y la comida', () => {
    const prompt = buildWeekMenuPrompt(
      [
        { key: '2026-11-12_lunch', date: '2026-11-12', meal: 'lunch' },
        { key: '2026-11-12_dinner', date: '2026-11-12', meal: 'dinner' },
      ],
      {
        preferences: DEFAULT_PREFERENCES,
        pantry: ['arroz'],
        recentTitles: ['Lentejas'],
        likedTitles: [],
        dislikedTitles: [],
      },
    );
    expect(prompt).toContain('1. Jueves 12 · comida');
    expect(prompt).toContain('2. Jueves 12 · cena');
    expect(prompt).toContain('Ingredientes disponibles: arroz');
    expect(prompt).toContain('Recetas recientes: Lentejas');
  });

  it('lee un plato por hueco', () => {
    const text = JSON.stringify({
      dishes: [{ title: ' Risotto ', description: 'Cremoso.', cuisine: 'Italiana' }],
    });
    expect(parseWeekMenu(text, 1)).toEqual([
      { title: 'Risotto', description: 'Cremoso.', cuisine: 'Italiana' },
    ]);
  });

  it('rechaza respuestas con otro número de platos o sin título', () => {
    expect(() => parseWeekMenu('{"dishes":[]}', 1)).toThrow();
    expect(() => parseWeekMenu('{"dishes":[{"title":""}]}', 1)).toThrow();
    expect(() => parseWeekMenu('no', 1)).toThrow();
  });

  it('escribe la petición de la receta a partir de la propuesta', () => {
    expect(proposalRequest({ title: 'Risotto', description: 'Cremoso.', cuisine: '' })).toBe(
      'Risotto. Cremoso.',
    );
  });
});
