import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuth } from '../../../testing/fake-auth';
import { FakePreferences } from '../../../testing/fake-preferences';
import { AuthService } from '../../core/auth/auth-service';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { displayName, UserMenu } from './user-menu';

@Component({
  imports: [UserMenu],
  template: '<app-user-menu [(open)]="open" />',
})
class Host {
  readonly open = signal(true);
}

describe('UserMenu', () => {
  let auth: FakeAuth;
  let prefs: FakePreferences;

  beforeEach(() => {
    auth = new FakeAuth();
    auth.signInAs('propietario', true);
    auth.currentUser.set({ uid: 'propietario', email: 'a@b.c', displayName: 'Iván Ivanov' });
    prefs = new FakePreferences();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: PreferencesService, useValue: prefs },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('dialog button')].find(
        (b) => b.textContent?.trim() === text,
      )!;
    return { fixture, el, button };
  }

  it('muestra el nombre de pila de la cuenta', async () => {
    const { el } = await render();
    expect(el.querySelector('.name')?.textContent).toBe('Iván');
    expect(el.querySelector('.avatar')?.textContent?.trim()).toBe('I');
  });

  it('guarda las cocinas, el nivel, el tiempo y las raciones', async () => {
    const { fixture, el, button } = await render();
    button('India').click();
    button('Avanzado').click();
    button('Sin límite').click();
    el.querySelector<HTMLButtonElement>('[aria-label="Más raciones"]')!.click();
    await fixture.whenStable();

    expect(prefs.preferences()).toMatchObject({
      cuisines: ['India'],
      skillLevel: 'advanced',
      maxMinutes: null,
      servings: 3,
    });
    expect(button('India').getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('output')?.textContent).toBe('3');
  });

  it('añade una cocina propia con «Otra»', async () => {
    const { fixture, el, button } = await render();
    button('Otra').click();
    await fixture.whenStable();
    const input = el.querySelector<HTMLInputElement>('.new-cuisine input')!;
    input.value = 'peruana';
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(prefs.preferences().customCuisines).toEqual(['Peruana']);
    expect(button('Peruana').getAttribute('aria-pressed')).toBe('true');
  });

  it('no baja de una ración', async () => {
    const { fixture, el } = await render();
    const less = el.querySelector<HTMLButtonElement>('[aria-label="Menos raciones"]')!;
    less.click();
    await fixture.whenStable();
    expect(prefs.preferences().servings).toBe(1);
    expect(less.disabled).toBe(true);
  });

  it('cierra sesión y vuelve a la pantalla de entrada', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const { fixture, button } = await render();
    button('Cerrar sesión').click();
    await fixture.whenStable();
    expect(auth.signOut).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/entrar');
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

describe('displayName', () => {
  it('usa el nombre de pila, o «Tú» si no hay nombre', () => {
    expect(displayName('Iván Ivanov')).toBe('Iván');
    expect(displayName('  ')).toBe('Tú');
    expect(displayName(null)).toBe('Tú');
  });
});
