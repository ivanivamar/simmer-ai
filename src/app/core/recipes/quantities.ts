import type { Unit } from './recipe';

/** Escala una cantidad a otras raciones, sin tocar la receta guardada. */
export function scaleQuantity(quantity: number | null, from: number, to: number): number | null {
  if (quantity === null || from <= 0) return quantity;
  return (quantity * to) / from;
}

/** Redondeo legible: enteros a partir de 10 y medios por debajo. */
function round(value: number): number {
  if (value >= 100) return Math.round(value / 5) * 5;
  if (value >= 10) return Math.round(value);
  return Math.max(0.5, Math.round(value * 2) / 2);
}

const number = (value: number) => String(round(value)).replace('.', ',');

/** «400 g», «2 cdas», «1», «Al gusto». */
export function formatQuantity(quantity: number | null, unit: Unit | null): string {
  if (quantity === null) return 'Al gusto';
  const n = number(quantity);
  if (unit === null || unit === 'ud') return n;
  if (unit === 'cda' || unit === 'cdta' || unit === 'pizca') {
    const plural = round(quantity) > 1 ? 's' : '';
    return `${n} ${unit === 'pizca' ? 'pizca' : unit}${plural}`;
  }
  return `${n} ${unit}`;
}
