import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';
import { Orb } from '../orb/orb';

/**
 * Campo de petición a la IA: borde en degradado, orbe a la izquierda y botón
 * de enviar. «compact» es la píldora de una línea de móvil, que crece al
 * escribir; «box» es el cuadro de texto de escritorio.
 * Enviar: botón o Ctrl/⌘ + Intro. Intro solo añade una línea.
 */
@Component({
  selector: 'app-prompt-field',
  imports: [Icon, Orb],
  templateUrl: './prompt-field.html',
  styleUrl: './prompt-field.sass',
  host: {
    '[class.prompt--box]': 'variant() === "box"',
    '[class.prompt--expanded]': 'expanded()',
  },
})
export class PromptField {
  readonly value = model('');
  readonly variant = input<'compact' | 'box'>('compact');
  readonly placeholder = input('Pídele una receta a Simmer…');
  readonly label = input('Pide una receta a la IA');
  /** Líneas visibles sin escribir (solo en «box»). */
  readonly minRows = input(1);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Sin orbe, para responder a una pregunta de Simmer. */
  readonly hideOrb = input(false, { transform: booleanAttribute });
  readonly sendLabel = input('Enviar');
  readonly submitted = output<string>();

  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('textarea');
  private readonly lines = signal(1);

  protected readonly canSend = computed(() => !this.disabled() && this.value().trim() !== '');
  protected readonly expanded = computed(() => this.variant() === 'box' || this.lines() > 1);
  protected readonly rows = computed(() =>
    this.variant() === 'box' ? Math.max(this.minRows(), 1) : 1,
  );

  protected onInput(text: string): void {
    this.value.set(text);
    this.resize();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.send();
    }
  }

  protected send(): void {
    const text = this.value().trim();
    if (!this.canSend()) return;
    this.submitted.emit(text);
  }

  /** Pone el foco en el campo, por ejemplo al llegar desde un estado vacío. */
  focus(): void {
    this.textarea().nativeElement.focus();
  }

  /** Ajusta el alto al texto, hasta seis líneas; a partir de ahí se desplaza. */
  private resize(): void {
    const el = this.textarea().nativeElement;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 22;
    el.style.height = 'auto';
    const lines = Math.min(6, Math.max(this.rows(), Math.round(el.scrollHeight / lineHeight)));
    el.style.height = `${lines * lineHeight}px`;
    this.lines.set(lines);
  }
}
