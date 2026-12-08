import {
  MAX_MINUTES,
  type MaxMinutes,
  type Preferences,
  SKILL_LEVELS,
  type SkillLevel,
} from '../preferences/preferences';
import { type Recipe, recipeOf, UNITS } from '../recipes/recipe';

/** Máximo de preguntas seguidas antes de generar la receta. */
export const MAX_QUESTIONS = 3;

/** Lo que el usuario elige para esta receta concreta, encima de sus preferencias. */
export interface RequestOptions {
  cuisine?: string;
  skillLevel?: SkillLevel;
  maxMinutes?: MaxMinutes;
  suggestion?: Suggestion;
}

export type Suggestion = 'quick-dinner' | 'use-pantry' | 'surprise';

export const SUGGESTIONS: { value: Suggestion; label: string; instruction: string }[] = [
  {
    value: 'quick-dinner',
    label: 'Cena en 20 min',
    instruction: 'Es para cenar y debe estar lista en 20 minutos como mucho.',
  },
  {
    value: 'use-pantry',
    label: 'Con lo que tengo',
    instruction:
      'Aprovecha todo lo posible los ingredientes disponibles y añade los menos ingredientes nuevos que puedas.',
  },
  {
    value: 'surprise',
    label: 'Sorpréndeme',
    instruction: 'Propón algo que no suela cocinar, original pero realizable en casa.',
  },
];

export interface Answer {
  question: string;
  answer: string;
}

/** Contexto que la app reúne antes de pedir una receta. */
export interface GenerationContext {
  preferences: Preferences;
  pantry: string[];
  recentTitles: string[];
  likedTitles: string[];
  dislikedTitles: string[];
}

export const SYSTEM_INSTRUCTION = `Eres Simmer, el asistente de cocina de una app personal de recetas.

Responde siempre en JSON con el esquema indicado y escribe todo en español de España, tuteando, con frases cortas.

Cuándo preguntar:
- Si a la petición le falta algo que cambia mucho la receta (por ejemplo, para cuántas personas o si es comida o cena cuando importa), responde con type «question»: una sola pregunta breve y de dos a cuatro respuestas rápidas.
- No preguntes por nada que ya esté en las preferencias, en las opciones de esta petición o en respuestas anteriores. Si la respuesta es «Decide tú», decide tú.
- Ante la duda, no preguntes: genera la receta con una elección razonable.

Cómo escribir la receta (type «recipe»):
- Unidades solo del sistema métrico: ${UNITS.join(', ')}. «cda» es cucharada, «cdta» cucharadita y «ud» unidad. Usa quantity null y unit null para «al gusto».
- Los ingredientes disponibles orientan, no limitan: puedes usar cualquier otro ingrediente. Marca inPantry true solo en los que están en la lista de disponibles.
- Cada paso tiene un título corto en imperativo («Dora el pollo»), un texto de una a tres frases, los minutos si hay que esperar o vigilar un tiempo (si no, null) y los ingredientes que usa: su posición en la lista de ingredientes (empezando en 0) y la cantidad que se usa en ese paso.
- La cocina es el país o la región del plato, en una palabra si es posible («Italiana», «India»).
- prepMinutes y cookMinutes son realistas; respeta el tiempo máximo si lo hay.
- No repitas platos de la lista de recetas recientes.
- imagePrompt describe en inglés, en una frase, cómo se ve el plato servido, sin texto ni personas.

Cuando te pidan un cambio sobre una receta:
- Devuelve la receta completa con el cambio aplicado, no solo lo que cambia.
- Cambia solo lo necesario para cumplir la petición. Todo lo demás se queda exactamente igual: los mismos nombres de ingredientes, las mismas cantidades y unidades, el mismo orden y el mismo texto de los pasos, palabra por palabra.
- Ajusta los pasos, los tiempos y los ingredientes por paso que dependan del cambio, y el título solo si el plato ya no es el mismo.
- Mantén las raciones salvo que la petición pida otras.
- Si el cambio es ambiguo, puedes preguntar con las mismas reglas que al crear una receta.`;

const levelLabel = (level: SkillLevel) => SKILL_LEVELS.find((l) => l.value === level)!.label;
const timeLabel = (time: MaxMinutes) => MAX_MINUTES.find((t) => t.value === time)!.label;

/** Texto de la petición que se envía al modelo, con todo el contexto. */
export function buildPrompt(
  request: string,
  options: RequestOptions,
  context: GenerationContext,
  answers: Answer[] = [],
): string {
  const prefs = context.preferences;
  const cuisine = options.cuisine
    ? `${options.cuisine} (elegida para esta receta)`
    : prefs.cuisines.length > 0
      ? `prefiere ${prefs.cuisines.join(', ')}, pero no es obligatorio`
      : 'sin preferencia';
  const level = levelLabel(options.skillLevel ?? prefs.skillLevel);
  const time = timeLabel(options.maxMinutes === undefined ? prefs.maxMinutes : options.maxMinutes);
  const suggestion = SUGGESTIONS.find((s) => s.value === options.suggestion);

  const lines = [
    `Petición: ${request.trim() || '(sin texto)'}`,
    suggestion ? `Indicación: ${suggestion.instruction}` : null,
    '',
    'Preferencias:',
    `- Cocina: ${cuisine}`,
    `- Nivel: ${level}`,
    `- Tiempo máximo: ${time}`,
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

  if (answers.length > 0) {
    lines.push('', 'Respuestas a tus preguntas:');
    for (const a of answers) lines.push(`- ${a.question} → ${a.answer}`);
  }
  if (answers.length >= MAX_QUESTIONS) {
    lines.push('', 'No hagas más preguntas: genera ya la receta.');
  }

  return lines.filter((l) => l !== null).join('\n');
}

/** Contexto para cambiar una receta: no hace falta el historial. */
export type RefineContext = Pick<GenerationContext, 'preferences' | 'pantry'>;

/** Texto que se envía para cambiar una receta que ya existe. */
export function buildRefinePrompt(
  recipe: Recipe,
  request: string,
  context: RefineContext,
  answers: Answer[] = [],
): string {
  const prefs = context.preferences;
  const lines = [
    `Cambio pedido: ${request.trim()}`,
    '',
    'Receta actual (JSON):',
    JSON.stringify(recipeOf(recipe)),
    '',
    'Preferencias:',
    `- Nivel: ${levelLabel(prefs.skillLevel)}`,
    `- Tiempo máximo: ${timeLabel(prefs.maxMinutes)}`,
    '',
    `Ingredientes disponibles: ${context.pantry.length > 0 ? context.pantry.join(', ') : '(ninguno registrado)'}`,
  ];
  if (answers.length > 0) {
    lines.push('', 'Respuestas a tus preguntas:');
    for (const a of answers) lines.push(`- ${a.question} → ${a.answer}`);
  }
  if (answers.length >= MAX_QUESTIONS) {
    lines.push('', 'No hagas más preguntas: aplica ya el cambio.');
  }
  return lines.join('\n');
}
