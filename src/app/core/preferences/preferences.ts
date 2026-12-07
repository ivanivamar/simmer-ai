export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
/** Minutos como máximo; null es «sin límite». */
export type MaxMinutes = 15 | 30 | 60 | null;

/** Preferencias por defecto que Simmer aplica a cada receta. */
export interface Preferences {
  cuisines: string[];
  skillLevel: SkillLevel;
  maxMinutes: MaxMinutes;
  servings: number;
  /** Cocinas añadidas con «Otra», además de las predefinidas. */
  customCuisines: string[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  cuisines: [],
  skillLevel: 'intermediate',
  maxMinutes: 30,
  servings: 2,
  customCuisines: [],
};

export const BASE_CUISINES = [
  'Española',
  'Italiana',
  'Mexicana',
  'Japonesa',
  'India',
  'Tailandesa',
];

export const SKILL_LEVELS: { value: SkillLevel; label: string }[] = [
  { value: 'beginner', label: 'Principiante' },
  { value: 'intermediate', label: 'Intermedio' },
  { value: 'advanced', label: 'Avanzado' },
];

export const MAX_MINUTES: { value: MaxMinutes; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '60 min' },
  { value: null, label: 'Sin límite' },
];

export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 12;

export function clampServings(servings: number): number {
  return Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, Math.round(servings)));
}

/** Añade o quita una cocina de las preferidas. */
export function toggleCuisine(cuisines: string[], cuisine: string): string[] {
  return cuisines.includes(cuisine)
    ? cuisines.filter((c) => c !== cuisine)
    : [...cuisines, cuisine];
}

/**
 * Añade una cocina propia y la marca como preferida. Ignora nombres vacíos y
 * repetidos (sin distinguir mayúsculas ni tildes).
 */
export function addCustomCuisine(prefs: Preferences, name: string): Preferences {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) return prefs;
  const label = clean.charAt(0).toUpperCase() + clean.slice(1);
  const key = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const all = [...BASE_CUISINES, ...prefs.customCuisines];
  const existing = all.find((c) => key(c) === key(label));
  if (existing) {
    return prefs.cuisines.includes(existing)
      ? prefs
      : { ...prefs, cuisines: [...prefs.cuisines, existing] };
  }
  return {
    ...prefs,
    customCuisines: [...prefs.customCuisines, label],
    cuisines: [...prefs.cuisines, label],
  };
}

/** Completa con valores por defecto lo que falte en el documento guardado. */
export function fromStored(data: Partial<Preferences> | undefined): Preferences {
  return {
    ...DEFAULT_PREFERENCES,
    ...data,
    servings: clampServings(data?.servings ?? DEFAULT_PREFERENCES.servings),
  };
}
