import { signal } from '@angular/core';
import { fromStored, type Preferences } from '../app/core/preferences/preferences';
import type { PreferencesService } from '../app/core/preferences/preferences-service';

/** Sustituto de PreferencesService para tests: guarda en memoria. */
export class FakePreferences implements Pick<PreferencesService, 'preferences' | 'save'> {
  private readonly current = signal<Preferences>(fromStored(undefined));
  readonly preferences = this.current.asReadonly();
  save = vi.fn(async (preferences: Preferences) => this.current.set(preferences));
}
