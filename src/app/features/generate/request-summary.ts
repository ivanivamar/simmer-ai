import { MAX_MINUTES, type Preferences, SKILL_LEVELS } from '../../core/preferences/preferences';
import { type RequestOptions, SUGGESTIONS } from '../../core/ai/prompt';

/** Línea bajo la petición mientras se genera: «India · Principiante · Hasta 30 min». */
export function requestSummary(options: RequestOptions, prefs: Preferences): string {
  const parts: string[] = [];
  if (options.cuisine) parts.push(options.cuisine);
  const level = options.skillLevel ?? prefs.skillLevel;
  parts.push(SKILL_LEVELS.find((l) => l.value === level)!.label);
  const max = options.maxMinutes === undefined ? prefs.maxMinutes : options.maxMinutes;
  parts.push(
    max === null
      ? 'Sin límite de tiempo'
      : `Hasta ${MAX_MINUTES.find((t) => t.value === max)!.value} min`,
  );
  const suggestion = SUGGESTIONS.find((s) => s.value === options.suggestion);
  if (suggestion) parts.push(suggestion.label);
  return parts.join(' · ');
}
