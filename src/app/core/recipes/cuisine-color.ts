import { TAG_COLORS, type TagColor } from '../../shared/tag/tag';
import { normalizeText } from './normalize';

/** Colores fijos de las cocinas más habituales, como en las maquetas. */
const KNOWN: Record<string, TagColor> = {
  india: 'yellow',
  mexicana: 'red',
  japonesa: 'violet',
  espanola: 'green',
  italiana: 'blue',
  china: 'red',
  tailandesa: 'pink',
  francesa: 'blue',
  griega: 'blue',
  coreana: 'pink',
  marroqui: 'yellow',
  peruana: 'green',
};

/** Color de etiqueta para una cocina: siempre el mismo para la misma cocina. */
export function cuisineColor(cuisine: string): TagColor {
  const key = normalizeText(cuisine);
  if (KNOWN[key]) return KNOWN[key];
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TAG_COLORS[hash % TAG_COLORS.length];
}
