# Simmer AI

Aplicación personal de generación de recetas de cocina con IA. Las recetas se crean a partir de tus prompts, de tus recetas pasadas y de los ingredientes que tienes en la despensa. La despensa sirve de contexto, no de límite: lo que falte se añade a la lista de la compra.

## Funcionalidades previstas

- **Generación de recetas** a partir de una petición en lenguaje natural; la IA puede hacer preguntas antes de generar y aplicar cambios sobre la receta.
- **Preferencias rápidas** aplicables con un toque: tipo de cocina (por países), nivel de cocina y duración.
- **Historial** con favoritas y valoraciones, que la IA usa para aprender gustos y no repetirse.
- **Despensa**: lista sencilla de los ingredientes disponibles.
- **Imagen en cada receta**, generada por IA.
- **Lista de la compra** generada a partir de los ingredientes que faltan.
- **Planificador semanal** con generación de menús completos.

La aplicación es de uso personal, solo en español y con unidades métricas.

## Plataformas

Una sola app web, hecha con Angular, que se usa en **Android** (como app instalada mediante TWA) y en **Windows** (como PWA instalada desde Edge o Chrome).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 (standalone, signals), diseño propio «Orbe» (solo modo oscuro), PWA |
| Backend | Firebase: Auth, Firestore, Hosting, App Check, Remote Config |
| IA | Gemini mediante Firebase AI Logic |
| Imágenes | Generadas por IA |
| Android | TWA con Bubblewrap |
| Windows | PWA instalada |
| CI/CD | GitHub Actions (CI, despliegue web, build del APK) |

## Hoja de ruta

| Fase | Contenido |
|---|---|
| 0 | Base: Firebase, login, PWA, CI, despliegue y componentes base del diseño |
| 1 | Generación de recetas: petición, preguntas de la IA, progreso y receta |
| 2 | Recetas guardadas: inicio, búsqueda, favoritas, valoración y eliminar |
| 3 | Cambios sobre una receta, con marcas y deshacer |
| 4 | Despensa y lista de la compra |
| 5 | Planificador semanal |
| 6 | Modo cocina e imágenes generadas por IA |
| 7 | APK de Android con GitHub Actions |
| 8 | Pulido: sin conexión, App Check, accesibilidad |

El plan completo, con arquitectura, modelo de datos y riesgos, está en [docs/PLAN.md](docs/PLAN.md). Los pasos de configuración e implementación, en orden y con sus comprobaciones, están en [docs/PASOS.md](docs/PASOS.md).

## Estado

Plan y diseño terminados; proyecto Angular creado y fase 0 en marcha. La implementación la hace Claude; ver «Reparto del trabajo» en el plan.
