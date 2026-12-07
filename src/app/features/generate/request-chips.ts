import { booleanAttribute, Component, computed, inject, input } from '@angular/core';
import { MAX_MINUTES, SKILL_LEVELS, BASE_CUISINES } from '../../core/preferences/preferences';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { type RequestOptions, SUGGESTIONS } from '../../core/ai/prompt';
import { Chip } from '../../shared/chip/chip';
import { GenerationStore } from './generation-store';

interface PreferenceChip {
  key: 'cuisine' | 'skillLevel' | 'maxMinutes';
  name: string;
  values: { value: RequestOptions[keyof RequestOptions]; label: string }[];
}

/**
 * Chips bajo la petición: Cocina, Nivel y Tiempo pasan al valor siguiente con
 * cada toque y vuelven a vacío (vacío = «usa mi preferencia»); las sugerencias
 * se marcan de una en una. Valen solo para la próxima receta.
 */
@Component({
  selector: 'app-request-chips',
  imports: [Chip],
  template: `
    @for (chip of preferenceChips(); track chip.name) {
      <button appChip [raised]="raised()" [selected]="!!labelOf(chip)" (click)="cycle(chip)">
        {{ labelOf(chip) ? chip.name + ' · ' + labelOf(chip) : chip.name }}
      </button>
    }
    @for (s of suggestions; track s.value) {
      <button
        appChip
        [raised]="raised()"
        [selected]="store.options().suggestion === s.value"
        (click)="toggleSuggestion(s.value)"
      >
        {{ s.label }}
      </button>
    }
  `,
  styles: `
    :host
      display: flex
      flex-wrap: wrap
      gap: 6px
  `,
})
export class RequestChips {
  protected readonly store = inject(GenerationStore);
  private readonly prefs = inject(PreferencesService);
  /** Sobre una superficie (el saludo del inicio en móvil). */
  readonly raised = input(false, { transform: booleanAttribute });

  protected readonly suggestions = SUGGESTIONS;
  protected readonly preferenceChips = computed<PreferenceChip[]>(() => {
    const custom = this.prefs.preferences().customCuisines;
    return [
      {
        key: 'cuisine',
        name: 'Cocina',
        values: [...BASE_CUISINES, ...custom].map((c) => ({ value: c, label: c })),
      },
      { key: 'skillLevel', name: 'Nivel', values: SKILL_LEVELS },
      { key: 'maxMinutes', name: 'Tiempo', values: MAX_MINUTES },
    ];
  });

  protected labelOf(chip: PreferenceChip): string | null {
    const options = this.store.options();
    if (!(chip.key in options)) return null;
    return chip.values.find((v) => v.value === options[chip.key])?.label ?? null;
  }

  protected cycle(chip: PreferenceChip): void {
    this.store.options.update((options) => {
      const next = { ...options };
      const index =
        chip.key in options ? chip.values.findIndex((v) => v.value === options[chip.key]) : -1;
      if (index + 1 >= chip.values.length) delete next[chip.key];
      else (next as Record<string, unknown>)[chip.key] = chip.values[index + 1].value;
      return next;
    });
  }

  protected toggleSuggestion(value: RequestOptions['suggestion']): void {
    this.store.options.update((options) => ({
      ...options,
      suggestion: options.suggestion === value ? undefined : value,
    }));
  }
}
