import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from './button/button';
import { Chip } from './chip/chip';
import { Icon } from './icon/icon';
import { ICONS } from './icon/icons';
import { Orb } from './orb/orb';
import { Tag } from './tag/tag';

@Component({
  imports: [Button, Chip, Icon, Orb, Tag],
  template: `
    <button appButton id="primary">Cocinar</button>
    <a appButton id="round" variant="round" size="lg" href="/">x</a>
    <button appChip id="chip" [selected]="selected()">Nivel</button>
    <button appChip id="raised" raised>Tiempo</button>
    <app-tag color="green">Española</app-tag>
    <app-icon id="icon" name="favorite" [filled]="filled()" />
    <app-orb id="orb" [size]="58" [working]="working()" />
  `,
})
class Host {
  readonly selected = signal(false);
  readonly filled = signal(false);
  readonly working = signal(false);
}

describe('componentes base', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
    return { fixture, host: fixture.componentInstance, q };
  }

  it('aplica la variante y el tamaño del botón sin perder el elemento nativo', async () => {
    const { q } = await render();
    expect([...q('#primary').classList].sort()).toEqual(['btn', 'btn--primary']);
    expect([...q('#round').classList].sort()).toEqual(['btn', 'btn--lg', 'btn--round']);
    expect(q<HTMLAnchorElement>('#round').getAttribute('href')).toBe('/');
  });

  it('marca la chip elegida con aria-pressed', async () => {
    const { fixture, host, q } = await render();
    expect(q('#chip').getAttribute('aria-pressed')).toBe('false');
    expect(q('#chip').getAttribute('type')).toBe('button');
    host.selected.set(true);
    await fixture.whenStable();
    expect(q('#chip').getAttribute('aria-pressed')).toBe('true');
    expect(q('#raised').classList).toContain('chip--raised');
  });

  it('da a la etiqueta el color de su token', async () => {
    const { q } = await render();
    expect(q('app-tag').style.getPropertyValue('--tag')).toBe('var(--tag-green)');
  });

  it('dibuja el icono con o sin relleno', async () => {
    const { fixture, host, q } = await render();
    const path = () => q('#icon path').getAttribute('d');
    expect(path()).toBe(ICONS.favorite.outline);
    expect(q('#icon svg').getAttribute('aria-hidden')).toBe('true');
    host.filled.set(true);
    await fixture.whenStable();
    expect(path()).toBe(ICONS.favorite.fill);
  });

  it('muestra el halo del orbe solo mientras trabaja', async () => {
    const { fixture, host, q } = await render();
    expect(q('#orb').style.getPropertyValue('--orb-size')).toBe('58px');
    expect(q('#orb .halo')).toBeNull();
    host.working.set(true);
    await fixture.whenStable();
    expect(q('#orb .halo')).not.toBeNull();
    expect(q('#orb').classList).toContain('orb--working');
  });
});
