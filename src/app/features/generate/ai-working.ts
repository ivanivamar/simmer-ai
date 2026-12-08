import { Component, effect, input, output, signal } from '@angular/core';
import { DESKTOP_QUERY, mediaQuery } from '../../core/layout/media';
import type { AiQuestion } from '../../core/recipes/recipe';
import { Button } from '../../shared/button/button';
import { Icon } from '../../shared/icon/icon';
import { Orb } from '../../shared/orb/orb';

export type RowState = 'done' | 'current' | 'pending';

export interface ProgressRow {
  label: string;
  detail?: string | number;
  state: RowState;
}

/**
 * Panel de la IA trabajando: orbe, petición, una línea de contexto y, debajo,
 * la lista de progreso o la pregunta de Simmer. Lo usan «Generando una
 * receta», «Simmer pregunta» y «Aplicando un cambio».
 */
@Component({
  selector: 'app-ai-working',
  imports: [Button, Icon, Orb],
  templateUrl: './ai-working.html',
  styleUrl: './ai-working.sass',
  host: { '[class.asking]': '!!question()' },
})
export class AiWorking {
  readonly request = input('');
  /** Línea pequeña bajo la petición: las opciones o el título de la receta. */
  readonly context = input('');
  readonly rows = input<ProgressRow[]>([]);
  readonly question = input<AiQuestion | null>(null);
  readonly questionNumber = input(1);
  readonly maxQuestions = input(3);
  readonly answered = output<string>();

  protected readonly desktop = mediaQuery(DESKTOP_QUERY);
  protected readonly selected = signal<string | null>(null);

  constructor() {
    // Cada pregunta nueva empieza sin respuesta elegida.
    effect(() => {
      this.question();
      this.selected.set(null);
    });
  }

  protected send(answer: string | null): void {
    if (answer) this.answered.emit(answer);
  }
}
