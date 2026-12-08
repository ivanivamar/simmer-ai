import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { FocusLayout } from '../../shared/focus-layout/focus-layout';
import { PromptField } from '../../shared/prompt-field/prompt-field';
import { AiStop } from './ai-stop';
import { AiWorking, type ProgressRow, type RowState } from './ai-working';
import { GenerationStore } from './generation-store';
import { requestSummary } from './request-summary';

/** Pantallas «Generando una receta» y «Simmer pregunta». */
@Component({
  selector: 'app-generate-page',
  imports: [AiStop, AiWorking, FocusLayout, PromptField],
  templateUrl: './generate-page.html',
  styleUrl: './generate-page.sass',
})
export class GeneratePage {
  protected readonly store = inject(GenerationStore);
  private readonly prefs = inject(PreferencesService);
  private readonly router = inject(Router);

  protected readonly asking = computed(() => this.store.status() === 'asking');
  protected readonly summary = computed(() =>
    requestSummary(this.store.options(), this.prefs.preferences()),
  );
  protected readonly typed = signal('');

  /** Filas de la lista de progreso, en el orden en que la IA escribe. */
  protected readonly rows = computed<ProgressRow[]>(() => {
    const p = this.store.progress();
    const saving = this.store.status() === 'saving';
    const state = (done: boolean, started: boolean): RowState =>
      done ? 'done' : started ? 'current' : 'pending';
    return [
      { label: p.title ?? 'Pensando la receta…', state: state(!!p.title, true) },
      {
        label: p.ingredientCount !== null ? 'Ingredientes' : 'Eligiendo los ingredientes…',
        detail: p.ingredientCount ?? undefined,
        state: state(p.ingredientCount !== null, !!p.title),
      },
      {
        label: p.stepsDone ? 'Paso a paso' : 'Escribiendo los pasos…',
        state: state(p.stepsDone, p.ingredientCount !== null),
      },
      { label: saving ? 'Guardando la receta…' : 'Guardar la receta', state: state(false, saving) },
    ];
  });

  constructor() {
    // Sin generación en curso (por ejemplo, al recargar), no hay nada que ver aquí.
    if (this.store.status() === 'idle') {
      void this.router.navigateByUrl(`${inject(AREA_BASE)}/recetas`, { replaceUrl: true });
    }
    // Cada pregunta nueva empieza con el campo vacío.
    effect(() => {
      this.store.question();
      this.typed.set('');
    });
  }
}
