/**
 * Fechas de la semana. Las semanas van de lunes a domingo y se identifican
 * como las semanas ISO («2026-W50»). Las fechas se manejan en hora local y se
 * guardan como texto «AAAA-MM-DD» para que no les afecte la zona horaria.
 */

export type Meal = 'lunch' | 'dinner';

export const MEALS: { value: Meal; label: string }[] = [
  { value: 'lunch', label: 'Comida' },
  { value: 'dinner', label: 'Cena' },
];

export const MEAL_LABEL: Record<Meal, string> = { lunch: 'Comida', dinner: 'Cena' };

export const DAY_NAMES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;
export const DAY_INITIALS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** «AAAA-MM-DD» en hora local. */
export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Lee «AAAA-MM-DD» como mediodía local (así sumar días no cruza mal un cambio de hora). */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
  return next;
}

/** Lunes de la semana de esa fecha, a mediodía. */
export function mondayOf(date: Date): Date {
  const weekday = (date.getDay() + 6) % 7; // lunes = 0
  return addDays(date, -weekday);
}

/** Posición en la semana: lunes 0 … domingo 6. */
export function weekdayOf(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Semana ISO: «2026-W50». La semana 1 es la que contiene el primer jueves del año. */
export function weekIdOf(date: Date): string {
  const thursday = addDays(mondayOf(date), 3);
  const year = thursday.getFullYear();
  const firstThursday = addDays(mondayOf(new Date(year, 0, 4, 12)), 3);
  const week = Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * 86_400_000)) + 1;
  return `${year}-W${pad(week)}`;
}

/** Las siete fechas de la semana que empieza en ese lunes. */
export function weekDates(monday: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => isoDate(addDays(monday, i)));
}

/** Clave de un hueco: fecha y comida. */
export function slotKey(date: string, meal: Meal): string {
  return `${date}_${meal}`;
}

export function parseSlotKey(key: string): { date: string; meal: Meal } | null {
  const match = /^(\d{4}-\d{2}-\d{2})_(lunch|dinner)$/.exec(key);
  return match ? { date: match[1], meal: match[2] as Meal } : null;
}

/** «Del 9 al 15 de noviembre», «Del 30 de noviembre al 6 de diciembre». */
export function rangeLabel(monday: Date): string {
  const sunday = addDays(monday, 6);
  const end = `${sunday.getDate()} de ${MONTHS[sunday.getMonth()]}`;
  if (monday.getFullYear() !== sunday.getFullYear()) {
    return `Del ${monday.getDate()} de ${MONTHS[monday.getMonth()]} de ${monday.getFullYear()} al ${end} de ${sunday.getFullYear()}`;
  }
  if (monday.getMonth() !== sunday.getMonth()) {
    return `Del ${monday.getDate()} de ${MONTHS[monday.getMonth()]} al ${end}`;
  }
  return `Del ${monday.getDate()} al ${end}`;
}

/** «Jueves 12». */
export function dayLabel(date: string): string {
  const d = parseIsoDate(date);
  return `${DAY_NAMES[weekdayOf(d)]} ${d.getDate()}`;
}

/** Comida a la que toca mirar ahora: hasta las 16:00, la comida; después, la cena. */
export function currentMeal(now: Date): Meal {
  return now.getHours() < 16 ? 'lunch' : 'dinner';
}
