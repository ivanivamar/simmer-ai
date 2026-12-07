# Simmer AI — instrucciones para asistentes de código

Simmer AI es una app personal de recetas generadas con IA, para un único usuario. Antes de cambiar nada, lee `docs/PLAN.md` (qué se construye y por qué) y `docs/PASOS.md` (en qué orden). Si una tarea contradice el plan, avisa en lugar de seguir.

## El proyecto

- Angular 22 como PWA, que se usa instalada en Android (TWA con Bubblewrap) y en Windows (desde Edge o Chrome). No hay app nativa.
- Firebase: Auth con Google, Firestore con caché sin conexión, Hosting, App Check y Remote Config. Gemini se llama con Firebase AI Logic desde el cliente.
- Solo hay un usuario: todos los datos cuelgan de `users/{uid}` y las reglas solo dejan pasar al propietario. No añadas lógica multiusuario.

## Idioma

- Todo el texto visible está en español, de tú y sin signos de exclamación. No hay i18n: los textos van directamente en las plantillas.
- Solo sistema métrico (g, kg, ml, l, cdas, unidades).
- El código (nombres de clases, variables y archivos) está en inglés. Las rutas de la app están en español (`/recetas`, `/despensa`, `/despensa/compra`, `/semana`).
- Los mensajes de commit siguen Conventional Commits, con la descripción en español.

## Estructura

```
src/app/
  core/       sesión, Firebase, guardas, cliente de IA, modelos de datos
  shared/     componentes reutilizables del sistema de diseño
  features/   una carpeta por funcionalidad; cada página se carga de forma diferida
```

- Nombres de archivo en kebab-case y sin sufijo de tipo, como genera Angular 22: `recipes-page.ts` exporta `RecipesPage`.
- Los tests van junto al archivo que prueban, con el sufijo `.spec.ts`, y se ejecutan con Vitest.

## Diseño

- El diseño se llama «Orbe»: solo modo oscuro, casi monocromo, con el color reservado para la IA. La referencia es el sistema de diseño «Simmer AI» y el lienzo «Simmer AI — Pantallas»; ante cualquier duda, manda el sistema de diseño.
- Usa siempre las variables CSS de los tokens (`src/styles/_tokens.sass`), nunca colores, radios ni tamaños sueltos. Para el texto, los mixins de `src/styles/_type.sass` (`@use 'type'` y `+type.body`); para hover y pulsado, los de `_states.sass`.
- Antes de crear un componente, mira los de `src/app/shared/` y el catálogo en `/dev/componentes` (solo en desarrollo). Botones y chips son componentes de atributo sobre el elemento nativo: `<button appButton variant="round" aria-label="…">`.
- Componentes propios con Sass. No uses Angular Material; Angular CDK solo para comportamiento (superposiciones, foco, accesibilidad).
- Iconos de Material Symbols redondeados, sin relleno, con `<app-icon name="…" />`. Para usar uno nuevo, añádelo a `scripts/build-icons.mjs` y ejecuta `npm run icons`. Manrope y los iconos se sirven desde la app, no desde Google Fonts.
- Ningún estado de hover o de pulsado cambia el color ni el brillo del texto.
- Para avisar de algo, `ToastService.show(...)`; para confirmar una acción que no se puede deshacer, `await ConfirmService.ask(...)`. No crees avisos ni diálogos propios.
- En desarrollo, `/dev/app` monta la app entera con sesión, datos e IA ficticios (`features/dev/dev-area.ts`): sirve para probar pantallas sin iniciar sesión ni gastar peticiones. Las navegaciones de la zona con sesión usan `AREA_BASE` para funcionar también ahí.
- La disposición de escritorio empieza en 720 px (`DESKTOP_QUERY` en `core/layout/media.ts`). En Sass, usa la misma cifra.

## Antes de dar por terminado un cambio

Ejecuta `npm run lint`, `npm run format:check`, `npm test` y `npm run build`, y deja los cuatro sin errores.

## Angular y TypeScript

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

### TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

### Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

### Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

### State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

### Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

### Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection
