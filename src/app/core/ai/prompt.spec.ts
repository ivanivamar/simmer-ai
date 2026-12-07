import { DEFAULT_PREFERENCES } from '../preferences/preferences';
import { buildPrompt, type GenerationContext, MAX_QUESTIONS, SYSTEM_INSTRUCTION } from './prompt';

const context: GenerationContext = {
  preferences: { ...DEFAULT_PREFERENCES, cuisines: ['Italiana', 'India'], servings: 3 },
  pantry: ['arroz', 'cebolla'],
  recentTitles: ['Risotto de setas'],
  likedTitles: ['Tacos de pescado'],
  dislikedTitles: [],
};

describe('buildPrompt', () => {
  it('incluye la petición, las preferencias, la despensa y el historial', () => {
    const prompt = buildPrompt('algo con pollo', {}, context);
    expect(prompt).toContain('Petición: algo con pollo');
    expect(prompt).toContain('prefiere Italiana, India, pero no es obligatorio');
    expect(prompt).toContain('Nivel: Intermedio');
    expect(prompt).toContain('Tiempo máximo: 30 min');
    expect(prompt).toContain('Raciones: 3');
    expect(prompt).toContain('Ingredientes disponibles: arroz, cebolla');
    expect(prompt).toContain('Recetas recientes: Risotto de setas');
    expect(prompt).toContain('Le gustaron: Tacos de pescado');
    expect(prompt).not.toContain('No le gustaron');
  });

  it('las opciones de esta petición mandan sobre las preferencias', () => {
    const prompt = buildPrompt(
      'cena',
      { cuisine: 'Japonesa', skillLevel: 'advanced', maxMinutes: null, suggestion: 'quick-dinner' },
      context,
    );
    expect(prompt).toContain('Cocina: Japonesa (elegida para esta receta)');
    expect(prompt).toContain('Nivel: Avanzado');
    expect(prompt).toContain('Tiempo máximo: Sin límite');
    expect(prompt).toContain('20 minutos como mucho');
  });

  it('incluye las respuestas y, tras tres preguntas, prohíbe preguntar más', () => {
    const answers = Array.from({ length: MAX_QUESTIONS }, (_, i) => ({
      question: `Pregunta ${i}`,
      answer: 'Decide tú',
    }));
    const prompt = buildPrompt('cena', {}, context, answers);
    expect(prompt).toContain('- Pregunta 0 → Decide tú');
    expect(prompt).toContain('No hagas más preguntas');
    expect(buildPrompt('cena', {}, context, answers.slice(0, 1))).not.toContain('No hagas más');
  });

  it('pide el sistema métrico y que la despensa no limite', () => {
    expect(SYSTEM_INSTRUCTION).toContain('sistema métrico');
    expect(SYSTEM_INSTRUCTION).toContain('orientan, no limitan');
  });
});
