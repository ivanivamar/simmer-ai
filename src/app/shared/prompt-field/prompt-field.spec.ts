import { TestBed } from '@angular/core/testing';
import { PromptField } from './prompt-field';

describe('PromptField', () => {
  async function render() {
    const fixture = TestBed.createComponent(PromptField);
    const sent: string[] = [];
    fixture.componentInstance.submitted.subscribe((text) => sent.push(text));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const textarea = el.querySelector('textarea')!;
    const send = el.querySelector<HTMLButtonElement>('button.send')!;
    const type = async (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, el, textarea, send, sent, type };
  }

  it('no deja enviar una petición vacía', async () => {
    const { send, type } = await render();
    expect(send.disabled).toBe(true);
    await type('   ');
    expect(send.disabled).toBe(true);
  });

  it('envía el texto sin espacios sobrantes al pulsar el botón', async () => {
    const { send, sent, type } = await render();
    await type('  algo rápido con pollo  ');
    expect(send.disabled).toBe(false);
    send.click();
    expect(sent).toEqual(['algo rápido con pollo']);
  });

  it('envía con Ctrl + Intro, pero no con Intro solo', async () => {
    const { textarea, sent, type } = await render();
    await type('cena ligera');
    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sent).toEqual([]);
    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true }));
    expect(sent).toEqual(['cena ligera']);
  });

  it('usa la etiqueta y el texto de ejemplo para lectores de pantalla', async () => {
    const { textarea, send } = await render();
    expect(textarea.getAttribute('aria-label')).toBe('Pide una receta a la IA');
    expect(textarea.placeholder).toBe('Pídele una receta a Simmer…');
    expect(send.getAttribute('aria-label')).toBe('Enviar');
  });

  it('en escritorio es un cuadro de texto', async () => {
    const fixture = TestBed.createComponent(PromptField);
    fixture.componentRef.setInput('variant', 'box');
    fixture.componentRef.setInput('minRows', 3);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).toContain('prompt--box');
    expect(el.querySelector('textarea')!.rows).toBe(3);
  });
});
