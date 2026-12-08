import { Component, input, output, signal } from '@angular/core';
import { Icon } from '../../shared/icon/icon';

/**
 * Campo para añadir a una lista: texto, botón «Añadir» e Intro. Las
 * sugerencias aparecen como autocompletado nativo del navegador.
 */
@Component({
  selector: 'app-add-field',
  imports: [Icon],
  template: `
    <label class="field">
      <input
        #field
        type="text"
        autocomplete="off"
        enterkeyhint="done"
        [placeholder]="placeholder()"
        [attr.aria-label]="label()"
        [attr.list]="suggestions().length ? listId : null"
        [value]="text()"
        (input)="text.set(field.value)"
        (keydown.enter)="add()"
      />
      <button type="button" aria-label="Añadir" [disabled]="!text().trim()" (click)="add()">
        <app-icon name="add" />
      </button>
    </label>
    @if (suggestions().length) {
      <datalist [id]="listId">
        @for (name of suggestions(); track name) {
          <option [value]="name"></option>
        }
      </datalist>
    }
  `,
  styleUrl: './add-field.sass',
})
export class AddField {
  private static next = 0;

  readonly placeholder = input.required<string>();
  readonly label = input.required<string>();
  readonly suggestions = input<string[]>([]);
  readonly added = output<string>();

  protected readonly text = signal('');
  protected readonly listId = `sugerencias-${++AddField.next}`;

  protected add(): void {
    const text = this.text().trim();
    if (!text) return;
    this.added.emit(text);
    this.text.set('');
  }
}
