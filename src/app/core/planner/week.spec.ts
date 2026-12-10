import {
  addDays,
  currentMeal,
  dayLabel,
  isoDate,
  mondayOf,
  parseSlotKey,
  rangeLabel,
  slotKey,
  weekDates,
  weekIdOf,
} from './week';

const at = (value: string) => new Date(`${value}T12:00:00`);

describe('semanas', () => {
  it('calcula el lunes de cualquier día, también el domingo', () => {
    expect(isoDate(mondayOf(at('2026-11-12')))).toBe('2026-11-09');
    expect(isoDate(mondayOf(at('2026-11-15')))).toBe('2026-11-09');
    expect(isoDate(mondayOf(at('2026-11-09')))).toBe('2026-11-09');
  });

  it.each([
    ['2026-11-12', '2026-W46'],
    ['2026-12-10', '2026-W50'],
    ['2026-12-31', '2026-W53'],
    ['2027-01-03', '2026-W53'],
    ['2027-01-04', '2027-W01'],
    ['2025-12-29', '2026-W01'],
  ])('%s es la semana ISO %s', (date, week) => {
    expect(weekIdOf(at(date))).toBe(week);
  });

  it('da las siete fechas de lunes a domingo, aunque cambie el mes', () => {
    expect(weekDates(at('2026-11-30'))).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
  });

  it('suma días sin saltarse ninguno al cambiar la hora', () => {
    expect(isoDate(addDays(at('2026-10-24'), 1))).toBe('2026-10-25');
    expect(isoDate(addDays(at('2026-10-25'), 1))).toBe('2026-10-26');
  });

  it('describe el rango de la semana', () => {
    expect(rangeLabel(at('2026-11-09'))).toBe('Del 9 al 15 de noviembre');
    expect(rangeLabel(at('2026-11-30'))).toBe('Del 30 de noviembre al 6 de diciembre');
    expect(rangeLabel(at('2026-12-28'))).toBe('Del 28 de diciembre de 2026 al 3 de enero de 2027');
  });

  it('nombra el día', () => {
    expect(dayLabel('2026-11-12')).toBe('Jueves 12');
  });

  it('construye y lee la clave de un hueco', () => {
    expect(slotKey('2026-11-12', 'dinner')).toBe('2026-11-12_dinner');
    expect(parseSlotKey('2026-11-12_dinner')).toEqual({ date: '2026-11-12', meal: 'dinner' });
    expect(parseSlotKey('otra-cosa')).toBeNull();
  });

  it('hasta las cuatro de la tarde mira la comida; después, la cena', () => {
    expect(currentMeal(new Date('2026-11-12T13:00:00'))).toBe('lunch');
    expect(currentMeal(new Date('2026-11-12T19:00:00'))).toBe('dinner');
  });
});
