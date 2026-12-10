import type { OpenSlot, Proposal } from '../planner/plan';
import { dayLabel, MEAL_LABEL } from '../planner/week';
import { InvalidAiResponse } from './parse-response';
import { type GenerationContext } from './prompt';

/** Instrucciones de la llamada que propone el menú: solo títulos, sin recetas completas. */
export const WEEK_MENU_INSTRUCTION = `Eres Simmer, el asistente de cocina de una app personal de recetas.

Propones el menú de la semana de una persona: para cada hueco de la lista, en el mismo orden, un plato.
- Solo el título del plato, una descripción de una frase y la cocina (país o región, en una palabra si es posible).
- Varía cocinas, ingredientes principales y técnicas a lo largo de la semana; no repitas platos ni el mismo ingrediente principal dos días seguidos.
- Las comidas pueden ser más contundentes y las cenas más ligeras.
- Respeta las preferencias. Los ingredientes disponibles orientan, no limitan.
- No propongas platos de la lista de recetas recientes salvo que estén entre los que le gustaron.
- Escribe en español de España.

Responde en JSON con el esquema indicado.`;

export const WEEK_MENU_SCHEMA = {
  type: 'object',
  properties: {
    dishes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          cuisine: { type: 'string' },
        },
        required: ['title', 'description', 'cuisine'],
      },
    },
  },
  required: ['dishes'],
} as const;

/** Texto de la petición: los huecos libres y el mismo contexto que una receta. */
export function buildWeekMenuPrompt(slots: OpenSlot[], context: GenerationContext): string {
  const prefs = context.preferences;
  const lines = [
    'Huecos:',
    ...slots.map((s, i) => `${i + 1}. ${dayLabel(s.date)} · ${MEAL_LABEL[s.meal].toLowerCase()}`),
    '',
    'Preferencias:',
    `- Cocinas: ${prefs.cuisines.length > 0 ? `prefiere ${prefs.cuisines.join(', ')}, sin que sea obligatorio` : 'sin preferencia'}`,
    `- Raciones: ${prefs.servings}`,
    '',
    `Ingredientes disponibles: ${context.pantry.length > 0 ? context.pantry.join(', ') : '(ninguno registrado)'}`,
    context.recentTitles.length > 0
      ? `Recetas recientes: ${context.recentTitles.join('; ')}`
      : null,
    context.likedTitles.length > 0 ? `Le gustaron: ${context.likedTitles.join('; ')}` : null,
    context.dislikedTitles.length > 0
      ? `No le gustaron: ${context.dislikedTitles.join('; ')}`
      : null,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

/** Lee la respuesta: un plato por hueco, en el mismo orden. */
export function parseWeekMenu(text: string, count: number): Proposal[] {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new InvalidAiResponse('no es JSON');
  }
  const list = (json as { dishes?: unknown })?.dishes;
  if (!Array.isArray(list) || list.length !== count) {
    throw new InvalidAiResponse(`se esperaban ${count} platos`);
  }
  return list.map((value, i) => {
    const dish = value as Partial<Proposal> | null;
    const title = typeof dish?.title === 'string' ? dish.title.trim() : '';
    if (!title) throw new InvalidAiResponse(`plato ${i + 1} sin título`);
    return {
      title,
      description: typeof dish?.description === 'string' ? dish.description.trim() : '',
      cuisine: typeof dish?.cuisine === 'string' ? dish.cuisine.trim() : '',
    };
  });
}

/** La petición con la que se escribe la receta completa de una propuesta. */
export function proposalRequest(proposal: Proposal): string {
  return [proposal.title, proposal.description].filter(Boolean).join('. ');
}
