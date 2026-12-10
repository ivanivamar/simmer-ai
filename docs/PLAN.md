# Simmer AI — Plan del proyecto

> Estado: diseño completo; proyecto Angular creado, empezando la fase 0 · Última actualización: 2026-12-07

## 1. Visión

Simmer AI es una aplicación personal de generación de recetas con IA. Las recetas se generan a partir de tres fuentes de contexto:

1. **El prompt del usuario** ("algo rápido con pollo", "cena para invitados"...).
2. **Las recetas pasadas** (historial, favoritas y valoraciones), para aprender gustos y evitar repeticiones.
3. **La despensa actual**, como contexto y no como restricción.

### Principio clave: la despensa orienta, no limita

La IA no debe generar recetas usando _únicamente_ lo que hay en la despensa, porque los ingredientes que falten se pueden comprar después. En la práctica:

- La despensa se envía al modelo como "ingredientes disponibles", con la instrucción explícita de que puede añadir cualquier otro ingrediente.
- Cada ingrediente de la receta generada se marca como **en despensa** o **por comprar**.
- Los ingredientes "por comprar" alimentan la lista de la compra con un toque.
- Un control opcional por generación ("Aprovechar despensa": bajo / medio / alto) ajusta cuánto peso se da a lo que ya hay, sin llegar nunca a ser un filtro estricto por defecto.

## 2. Decisiones tomadas

| Tema             | Decisión                                                                                                                 | Motivo                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Plataformas      | **Android** (TWA) y **Windows** (PWA instalada desde Edge o Chrome)                                                      | Un solo código web para las dos; ver «Plataformas evaluadas» abajo           |
| Frontend         | Angular 22 (standalone, signals, zoneless), estilos en Sass                                                              | Requisito del proyecto                                                       |
| Backend          | Firebase (Auth, Firestore, Hosting, App Check)                                                                           | Requisito del proyecto                                                       |
| IA               | Gemini mediante **Firebase AI Logic** (modelo por defecto `gemini-3.8-flash`, configurable con Remote Config)            | Sin backend propio para las claves, salida JSON estructurada, capa gratuita  |
| Distribución web | PWA en Firebase Hosting; en Windows se instala como app de escritorio                                                    | Requisito del proyecto                                                       |
| Android          | **TWA con Bubblewrap**, compilada en GitHub Actions                                                                      | Envuelve la PWA sin código nativo                                            |
| Alcance          | **Uso personal, un único usuario**                                                                                       | Prioridad: coste cero y simplicidad                                          |
| Funciones extra  | Lista de la compra, planificador semanal, preferencias rápidas                                                           | Ver sección 4                                                                |
| Idioma           | Solo español (interfaz y recetas)                                                                                        | Sin i18n; textos directamente en las plantillas                              |
| Unidades         | Solo sistema métrico (g, kg, ml, l, cucharadas, unidades)                                                                | Se impone en el prompt y en el esquema                                       |
| Despensa         | Lista de nombres, sin cantidades ni caducidades                                                                          | Simplicidad; es contexto para la IA, no un inventario                        |
| Imágenes         | Generadas por IA para cada receta                                                                                        | Se ajustan a recetas que en su mayoría serán personalizadas; ver sección 4.7 |
| Diseño           | Estilo propio «Orbe»: oscuro y monocromo, con panel claro para la IA; solo modo oscuro; componentes hechos a mano        | Ver sección 5 y el sistema de diseño                                         |
| Iconos           | **Material Symbols** (la familia actual de Material Icons), estilo redondeado y sin relleno, servida desde la propia app | Encaja con los iconos de trazo de las maquetas y funciona sin conexión       |
| Icono de la app  | El orbe sobre el fondo oscuro de la app                                                                                  | Es la identidad de la IA en todo el diseño                                   |
| Estructura       | Tres pestañas (Recetas, Despensa, Semana), búsqueda y menú de usuario arriba, campo de petición a la IA siempre visible  | Ver sección 5                                                                |

### Plataformas evaluadas (2026-12-07)

Se valoró pasar a Flutter con apps nativas para Android y Windows, y se descartó. En Flutter para Windows, Firebase está en beta y «no está pensado para producción», y no existen AI Logic, Cloud Functions, App Check ni Remote Config. Eso obligaba a montar Cloud Functions en el plan de pago y a programar a mano el inicio de sesión con Google en Windows. Con la web, Firebase está completo y es estable, y en Windows la PWA instalada se abre en su propia ventana, aparece en el menú Inicio y se actualiza sola.

También se valoraron React o Svelte, Supabase, otro proveedor de IA, Electron o Tauri para Windows y otros frameworks nativos. Ninguno mejora este caso. La única alternativa que queda abierta es **Capacitor en lugar de la TWA** para Android, si hiciera falta algo nativo (por ejemplo, que el temporizador avise con el móvil bloqueado). Usa el mismo código Angular, así que se puede cambiar más adelante sin rehacer la app.

### Reparto del trabajo

**Claude implementa la aplicación completa:** el código de Angular, las reglas de seguridad, los tests, los workflows de GitHub Actions y la configuración del proyecto Android. También mantiene este plan, la guía de pasos y el diseño.

**Iván hace lo que necesita su cuenta o sus dispositivos:** acciones en las consolas de Firebase y Google Cloud, generar el keystore de Android y guardar los secretos en GitHub, probar en el móvil y en el PC, revisar los cambios y tomar las decisiones abiertas.

Forma de trabajo:

- El código vive en el repositorio `ivanivamar/simmer-ai` y en la carpeta del proyecto en el PC de Iván.
- Cada paso de la guía es un cambio pequeño, con sus tests, que Iván revisa y prueba antes de seguir.
- Claude puede ejecutar la app en su entorno, probarla en un navegador y compararla con las maquetas. Lo que depende del dispositivo (instalar la PWA en Windows, la TWA en Android, el inicio de sesión real) lo comprueba Iván.

Consecuencias del alcance personal: no hace falta Play Store (el APK se instala desde GitHub Releases), ni cuotas por usuario, ni monetización, ni textos legales. El acceso se limita a una sola cuenta mediante las reglas de seguridad.

## 3. Arquitectura

```
┌──────────────────────────┐      ┌───────────────────────────────┐
│  PWA Angular 22          │      │  Firebase                     │
│  (Firebase Hosting)      │◄────►│  · Auth (Google)              │
│  · Service worker        │      │  · Firestore (+ caché offline)│
│  · Signals + zoneless    │      │  · AI Logic → Gemini          │
└───────────▲──────────────┘      │  · App Check                  │
            │                     │  · Remote Config (modelo IA)  │
┌───────────┴──────────────┐      └───────────────────────────────┘
│  Android: APK (TWA)      │
│  Bubblewrap + GH Actions │
├──────────────────────────┤
│  Windows: PWA instalada  │
│  desde Edge o Chrome     │
└──────────────────────────┘
```

- **Sin Cloud Functions en el MVP.** Firebase AI Logic permite llamar a Gemini desde el cliente, protegido con App Check, por lo que el proyecto puede mantenerse en el plan gratuito (Spark).
- **Capa de abstracción de IA.** Todo el acceso al modelo pasa por un servicio `RecipeAiService` con una interfaz propia (`generateRecipe`, `generateWeekPlan`, `refineRecipe`). Si en el futuro se cambia de proveedor, solo cambia la implementación.
- **Modelo configurable.** El nombre del modelo Gemini se lee de Remote Config (con valor por defecto en el código), ya que los modelos se renuevan y retiran con frecuencia.
- **Offline.** Firestore con caché persistente: recetas guardadas, despensa, lista de la compra y plan semanal se consultan y editan sin conexión. La generación requiere conexión.

### Estructura de carpetas propuesta

```
src/app/
  core/          auth, firebase, guardas, servicio de IA, modelos
  shared/        componentes UI reutilizables (chips, tarjetas, diálogos)
  features/
    generate/    petición, preguntas de la IA y pantalla de progreso
    recipes/     historial, favoritas, detalle de receta
    pantry/      despensa
    shopping/    lista de la compra
    planner/     planificador semanal
    settings/    preferencias por defecto, cuenta
```

Cada funcionalidad se carga de forma diferida (lazy routes).

## 4. Funcionalidades

### 4.1 Generación de recetas (núcleo)

El flujo tiene cuatro momentos, cada uno con su pantalla:

1. **Petición.** Desde el campo de petición, presente en todas las secciones. Es un cuadro de texto: en móvil ocupa una línea y crece al escribir.
2. **Preguntas (opcional).** Si a la petición le falta algo que cambia la receta, la IA pregunta antes de generar: una pregunta por pantalla, con respuestas rápidas, la opción «Decide tú» para saltarla y respuesta libre. Como mucho dos o tres seguidas, y nunca sobre algo que ya esté en las preferencias.
3. **Generación.** Una pantalla de progreso con el orbe animado, la petición y la lista de lo que se va generando (título, ingredientes, pasos, imagen), con botón para detener.
4. **Receta.** El resultado se muestra como página de receta, no como texto de chat.

**Cambios sobre una receta.** Desde la página de receta se pide un cambio en lenguaje natural ("más picante y sin leche de coco"). Se aplica sobre la misma receta, pasando por la pantalla de progreso, y al terminar la receta muestra marcado lo que ha cambiado (quitado, nuevo, cantidad anterior) con un botón «Deshacer». Las marcas desaparecen al guardar o al empezar a cocinar. La IA también puede preguntar aquí si el cambio es ambiguo.

Requisitos técnicos:

- Respuesta en **JSON estructurado** (esquema fijo) para poder renderizar, guardar y reutilizar la receta: título, descripción, cocina, dificultad, tiempos, raciones, ingredientes (nombre, cantidad, unidad métrica, en despensa sí/no), pasos (con título breve y duración), consejos y una descripción breve del plato para generar la imagen (sección 4.7).
- La respuesta del modelo debe poder ser una **pregunta** (texto, opciones) en lugar de una receta; el esquema lo contempla.
- Un cambio devuelve la receta completa nueva; la app calcula las diferencias con la anterior para marcarlas, y guarda la anterior para poder deshacer.
- Generación en streaming, para ir marcando el progreso por partes.

**Composición del contexto enviado al modelo:**

| Bloque       | Contenido                                                                                     | Límite orientativo            |
| ------------ | --------------------------------------------------------------------------------------------- | ----------------------------- |
| Sistema      | Rol, idioma, reglas (la despensa no restringe), esquema de salida                             | fijo                          |
| Preferencias | Cocina, nivel, duración, raciones seleccionadas                                               | corto                         |
| Despensa     | Lista de ingredientes disponibles                                                             | todos (nombres)               |
| Historial    | Títulos de las últimas ~15 recetas (para no repetir) + favoritas y valoraciones (para gustos) | resumen, no recetas completas |
| Prompt       | Texto del usuario                                                                             | —                             |

### 4.2 Preferencias rápidas

Requisito: deben poder aplicarse de forma sencilla. No se incluyen dietas ni alergias.

- **Tipo de cocina** (por países/regiones): española, italiana, mexicana, japonesa, india, tailandesa, etc. Selección múltiple o "sorpréndeme".
- **Nivel de cocina**: principiante / intermedio / avanzado.
- **Duración**: ≤ 15 min / ≤ 30 min / ≤ 60 min / sin límite.

Diseño de interacción:

- En el inicio, bajo el campo de petición, hay tres **chips de preferencia** (Cocina, Nivel, Tiempo). Cada toque pasa al valor siguiente y lo muestra dentro del chip («Nivel · Intermedio»); tras el último vuelve a vacío. Un chip vacío significa «usa mi valor por defecto».
- Junto a ellos hay **chips de sugerencia** («Cena en 20 min», «Con lo que tengo», «Sorpréndeme»), que se marcan de uno en uno y añaden una instrucción a la petición.
- Lo elegido en los chips vale solo para esa generación.
- Los valores por defecto (cocinas preferidas, nivel, tiempo máximo y raciones) se editan en el **menú de usuario** y se aplican a todas las recetas salvo que la petición diga otra cosa.
- La lista de cocinas es editable (chip «Otra» en el menú de usuario).

### 4.3 Recetas guardadas

- Cuadrícula de recetas en el inicio, con la receta planificada para hoy arriba.
- **Búsqueda** desde la barra superior, disponible en todas las secciones: busca en el título, la cocina y los ingredientes de las recetas guardadas. Sin resultados, ofrece pedirle la receta a Simmer con el texto buscado.
- Valoración sencilla (me gustó / no me gustó) y marcado de favorita; ambas se usan como señal para la IA.
- Selector de raciones en la página de receta: las cantidades se recalculan al vuelo, sin modificar la receta guardada.
- Pedir un cambio a Simmer desde el botón del orbe (flujo de 4.1).
- Menú de opciones: añadir a la semana, regenerar la imagen, usar una foto propia y eliminar la receta, esta última con confirmación.
- Marcar una receta como **cocinada** al terminar el modo cocina (fecha); al hacerlo se ofrece quitar de la despensa los ingredientes que se hayan agotado.

### 4.4 Despensa

- Lista sencilla de nombres de ingredientes. Sin cantidades ni caducidades: un ingrediente está o no está.
- Cada ingrediente tiene una categoría (verduras y frutas, despensa seca, especias, nevera, básicos), que asigna la IA al añadirlo; la lista se filtra por categoría.
- Desde cada ingrediente se puede quitar o mandar a la lista de la compra: deslizando la fila en móvil, con botones en escritorio.
- Alta rápida con autocompletado a partir de ingredientes usados antes.
- Entrada desde la lista de la compra: al marcar un artículo como comprado, pasa a la despensa.

### 4.5 Lista de la compra

- Se alimenta de los ingredientes "por comprar" de una receta o de todo el plan semanal.
- Fusión de duplicados (mismo ingrediente en varias recetas) sumando cantidades cuando la unidad coincide.
- Artículos manuales, marcado de comprado, y traspaso a la despensa.

### 4.6 Planificador semanal

- Vista de semana con huecos por día (comida / cena).
- Asignar recetas guardadas a un hueco (desde el hueco o desde el menú de opciones de la receta), o **generar un menú semanal completo** con la IA respetando las preferencias y variando cocinas.
- El menú se genera en dos pasos (decidido el 2026-12-10): primero Simmer propone solo el título, una frase y la cocina para cada hueco libre desde hoy, en una llamada pequeña; después, cada idea se convierte en receta completa al pulsar «Preparar la receta» (o «Preparar todas»), que se guarda en tus recetas y queda en su hueco. Las ideas que no convencen se quitan sin gastar más cuota.
- Botón "generar lista de la compra de la semana".

### 4.7 Imágenes de las recetas

Las imágenes las genera la IA. Como la mayoría de las recetas serán personalizadas, una imagen generada se ajusta al plato concreto mejor que una foto de banco.

- El modelo de texto devuelve con la receta una descripción visual breve del plato (`imagePrompt`); con ella se pide la imagen a un modelo de imagen de Gemini.
- La imagen se genera **después** de mostrar la receta, para no retrasar el texto; mientras tanto se ve un marcador de carga.
- Estilo visual fijo en el prompt (encuadre, luz, fondo) para que todas las imágenes de la app sean coherentes con el diseño.
- Acciones: regenerar la imagen, o sustituirla por una foto propia del plato cocinado.
- Solo se genera imagen para las recetas que se guardan, o bajo demanda, para no gastar cuota en recetas descartadas. _(Por confirmar.)_

Notas técnicas:

- Las imágenes hay que guardarlas. Cloud Storage para Firebase puede exigir el plan de pago Blaze; alternativa para seguir en el plan gratuito: guardar una versión comprimida (WebP, < 200 KB) en un documento de Firestore.
- Según la documentación de Firebase (diciembre de 2026), todos los modelos de imagen de Gemini exigen el plan de pago Blaze. Generar imágenes obligará a activarlo en la fase 6, o a prescindir de ellas.

### 4.8 Modo cocina

- Un paso por pantalla, con texto grande, barra de progreso por pasos y la pantalla siempre encendida (Wake Lock API).
- Los ingredientes de cada paso, con casilla para marcarlos según se añaden, y acceso a la lista completa.
- Temporizador cuando el paso indica un tiempo.
- **Preguntar a Simmer sobre el paso** ("¿puedo sustituir la leche de coco?"). El botón está en el diseño; la respuesta no está diseñada. _(Por confirmar.)_

### 4.9 Estados vacíos, errores y sesión

- **Estados vacíos.** Cada lista vacía invita a llenarla: en el inicio, tres ideas de petición; en la despensa, ingredientes básicos para añadir de un toque; en la compra, un enlace a la semana; en la semana, generar el menú.
- **Errores.** Se muestran en un aviso flotante. Si falla la generación, la app vuelve a la pantalla desde la que se pidió, conserva la petición en el campo y ofrece «Reintentar».
- **Sin conexión.** Un aviso flotante indica que se pueden ver y cocinar las recetas guardadas. Generar, cambiar una receta y generar imágenes requieren conexión; las ediciones de despensa, compra y semana se guardan en local y se sincronizan al volver.
- **Sesión.** Pantalla de entrada con un único botón «Continuar con Google». Cerrar sesión está en el menú de usuario.

### Fuera de alcance (por ahora)

App nativa de escritorio, iOS, reconocimiento de despensa por foto, dietas y alergias, uso multiusuario, publicación en Play Store, notificaciones push, otros idiomas, unidades imperiales, cantidades y caducidades en la despensa.

## 5. Diseño

**Estilo elegido: «Orbe».** Sustituye al estilo «editorial cálido» de la primera versión de este plan. El detalle (colores, tipografía, radios, componentes y estados de interacción) está en el sistema de diseño «Simmer AI» en Claude, y las pantallas en el lienzo «Simmer AI — Pantallas», página «Orbe». Este apartado solo resume; ante cualquier diferencia, manda el sistema de diseño.

### Principios

- **Solo modo oscuro**, casi monocromo: negro, grises y blanco, con una sola tipografía sans (Manrope).
- **El color es de la IA.** Aparece en el orbe, en el borde del campo de petición, en la pestaña activa y en etiquetas pequeñas.
- **El orbe representa a la IA:** una esfera de cristal oscuro con una franja de luz. Se anima cuando la IA está trabajando.
- **Panel claro solo donde interviene la IA o se lee una receta:** generar, preguntar, receta y modo cocina. Las pantallas de lista son oscuras.
- **Listas sin cajas:** tarjetas de receta y filas van directamente sobre el fondo; solo llevan fondo las tarjetas dentro del panel claro.
- **Campo de petición permanente:** en móvil, fijo sobre la barra de pestañas en todas las secciones.

### Pantallas diseñadas

Todas en móvil y escritorio, y enlazadas entre sí como prototipo:

| Grupo         | Pantallas                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entrada       | Entrar                                                                                                                                               |
| Recetas       | Inicio, inicio sin recetas, búsqueda, búsqueda sin resultados, receta guardada (con petición de cambio, menú de opciones y confirmación de eliminar) |
| IA            | Generando, pregunta de Simmer, receta generada, escribiendo un cambio, cambio en curso, cambios aplicados                                            |
| Cocina        | Modo cocina                                                                                                                                          |
| Despensa      | Despensa, despensa vacía, compra, compra vacía                                                                                                       |
| Semana        | Semana, semana sin planificar                                                                                                                        |
| Transversales | Menú de usuario, avisos flotantes (error y sin conexión), estados de interacción                                                                     |

### Estructura y navegación

Móvil y escritorio comparten la misma estructura; cambia dónde va el menú.

| Elemento       | Móvil                                | Escritorio                                         |
| -------------- | ------------------------------------ | -------------------------------------------------- |
| Barra superior | Búsqueda y botón del menú de usuario | Lo mismo, más las tres secciones en horizontal     |
| Secciones      | Barra inferior con tres pestañas     | En la barra superior                               |
| Contenido      | Ancho completo                       | Columna centrada, con el mismo diseño que en móvil |

- **Pantalla inicial:** Recetas, en ambos formatos.
- **Campo de petición a la IA:** en móvil, fijo sobre la barra de pestañas; en escritorio, en el saludo del inicio o fijo abajo en las demás secciones.
- **Pantallas de la IA y modo cocina:** ocultan las pestañas y usan una cabecera mínima con botón de volver.
- **Búsqueda:** siempre busca recetas guardadas, se esté donde se esté.
- **Menú de usuario:** nombre de la cuenta, preferencias por defecto (cocinas, nivel, tiempo máximo y raciones) y cerrar sesión.

Secciones:

1. **Recetas.** Recetas guardadas en cuadrícula, con la receta planificada para hoy arriba. Desde aquí se abren la generación (4.1), la página de receta y el modo cocina (4.8).
2. **Despensa.** Dos subpestañas con un selector arriba: Despensa y Compra. Se ve una lista cada vez.
3. **Semana.** Planificador semanal (4.6).

### Implementación

- Componentes propios con CSS y variables (design tokens), sin Angular Material. Angular CDK puede usarse para el comportamiento (superposiciones, foco, accesibilidad) sin imponer estilo.
- Diseño adaptable con un único conjunto de componentes: en escritorio cambia la posición del menú y el ancho máximo del contenido.

## 6. Modelo de datos (Firestore)

Todo cuelga del usuario para simplificar las reglas de seguridad.

```
users/{uid}
  ├─ (doc)                  preferences { cuisines[], skillLevel, maxMinutes, servings,
  │                                       customCuisines[] }
  ├─ pantry/{itemId}        name, nameKey, category, createdAt
  ├─ recipes/{recipeId}     title, description, cuisine, difficulty,
  │                         prepMinutes, cookMinutes, servings,
  │                         ingredients[] { name, nameKey, quantity, unit },
  │                         steps[] { title, text, minutes?, ingredients[] { index, quantity } },
  │                         tips[], imagePrompt, imageThumb?, imageSource (ai|own),
  │                         prompt, paramsUsed, searchText,
  │                         rating (-1|0|1), favorite, cookedAt[],
  │                         lastChange? { request, at, previous },
  │                         createdAt, updatedAt
  │    └─ media/image       data (WebP comprimido), updatedAt
  ├─ shopping/{itemId}      name, nameKey, quantity?, unit?, checked, checkedAt?,
  │                         sourceRecipeIds[], createdAt
  └─ plans/{weekId}         slots { "2026-11-12_dinner": { recipeId } | { proposal: { title, description, cuisine } } }   (weekId = 2026-W46)
```

Decisiones que salen del diseño:

- **`nameKey`.** Nombre normalizado del ingrediente (minúsculas, sin tildes, singular). Sirve para saber si un ingrediente de una receta está en la despensa, para fusionar duplicados en la compra y para el autocompletado. Lo genera la app, no la IA.
- **«En despensa» y «por comprar» no se guardan en la receta.** Se calculan al mostrarla comparando `nameKey` con la despensa, porque la despensa cambia después de generar. La marca que devuelve el modelo solo se usa en la primera vista.
- **`category` de la despensa.** Valor de una lista cerrada (verduras y frutas, despensa seca, especias, nevera, básicos). La asigna la IA al añadir el ingrediente; si no hay conexión se guarda sin categoría y se asigna después.
- **Ingredientes por paso.** Cada paso lista qué ingredientes usa (índice en `ingredients[]`) y cuánto, para el modo cocina. El esquema de la IA debe pedirlo.
- **Raciones.** Se guardan las de la receta base; el selector de raciones escala las cantidades al mostrarlas y no escribe nada.
- **Deshacer un cambio.** `lastChange.previous` guarda la versión anterior completa (título, ingredientes, pasos, tiempos) junto con la petición. La app calcula las marcas de «Quitado», «Nuevo» y «Antes…» comparando ambas. `lastChange` se borra al guardar, al empezar a cocinar o al deshacer; solo se conserva un nivel.
- **Imagen aparte.** La imagen va en un subdocumento (`media/image`) para que la cuadrícula de recetas no descargue las imágenes completas al listar y para no acercarse al límite de 1 MB por documento. En el documento de la receta solo queda una miniatura muy pequeña (`imageThumb`) para la cuadrícula. Si al final se usa Cloud Storage, el subdocumento se sustituye por una URL.
- **Búsqueda en el cliente.** Con un solo usuario y recetas en caché, se filtra en memoria sobre `searchText` (título, cocina e ingredientes normalizados). No hace falta un servicio de búsqueda.
- **Semana.** Cada hueco se identifica por fecha y comida, lo que permite navegar entre semanas. Al eliminar una receta hay que quitarla también de los planes.
- **Guardado automático.** La receta generada se guarda sola al terminar (decidido el 2026-12-07); lo que no guste se elimina.

### Respuesta de la IA

El esquema de salida es una unión de dos formas:

```
{ type: "question", text, options[] }
{ type: "recipe", title, description, cuisine, difficulty, prepMinutes, cookMinutes,
  servings, ingredients[], steps[], tips[], imagePrompt }
```

La asignación de categoría a un ingrediente de la despensa es una llamada aparte, pequeña, que admite varios ingredientes a la vez.

**Reglas de seguridad:** lectura y escritura solo si `request.auth.uid` coincide con el `{uid}` de la ruta y además es el UID del propietario (lista blanca de una sola cuenta). Cualquier otra cuenta de Google que inicie sesión no puede leer ni escribir nada.

## 7. Android, Windows y GitHub Actions

- **Bubblewrap** genera el proyecto Android a partir del `manifest.webmanifest` de la PWA desplegada.
- **Digital Asset Links:** `/.well-known/assetlinks.json` servido desde Firebase Hosting con la huella SHA-256 del keystore de firma; sin él, la app se abre con barra de navegador.
- **Firma:** keystore propio guardado en GitHub Secrets (base64 + contraseñas). Hay que conservar una copia de seguridad: si se pierde, las actualizaciones obligan a desinstalar.

### Windows

- La app se instala desde Edge o Chrome con «Instalar Simmer AI». Queda en el menú Inicio y en la barra de tareas, se abre en su propia ventana y se actualiza sola al publicar una versión nueva.
- La disposición de escritorio de las maquetas se usa por el ancho de la ventana, no por el sistema: una ventana estrecha usa la disposición móvil.

### Flujos de trabajo

| Workflow         | Disparador          | Pasos                                                                               |
| ---------------- | ------------------- | ----------------------------------------------------------------------------------- |
| `ci.yml`         | Pull request / push | Instalar, lint, tests unitarios, build                                              |
| `deploy-web.yml` | Push a `main`       | Build de producción y despliegue a Firebase Hosting (canales de vista previa en PR) |
| `android.yml`    | Tag `v*` o manual   | Bubblewrap build, firma del APK, publicación en GitHub Releases                     |

## 8. Fases

Cada fase termina con algo que se puede usar. Entre paréntesis, las pantallas del lienzo que cubre. Los pasos concretos de cada fase, con su orden y sus comprobaciones, están en [PASOS.md](PASOS.md).

| Fase                     | Contenido                                                                                                                                                                                                                                                                                                                                                                                                          | Resultado                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| **0. Base**              | Proyecto Angular 22, proyecto Firebase, Auth con Google y lista blanca, reglas de Firestore, PWA instalable, `ci.yml` y `deploy-web.yml`. Tokens del sistema de diseño como variables CSS y componentes base: botones, chips, orbe, campo de petición, aviso flotante, diálogo, estado vacío. Armazón de navegación: barra superior, pestañas y menú de usuario. (Entrar, menú de usuario, estados de interacción) | App vacía desplegada, con login y navegación |
| **1. Generación**        | `RecipeAiService`, esquema de salida con pregunta o receta, streaming, validación y reintento. Flujo petición → preguntas → progreso → receta, chips de preferencia y sugerencia, guardar. (Inicio sin recetas, generando, pregunta, receta generada, aviso de error)                                                                                                                                              | Primera receta generada y guardada           |
| **2. Recetas**           | Cuadrícula del inicio, página de receta guardada, raciones, favorita, valoración, búsqueda, menú de opciones y eliminar. Historial y preferencias por defecto en el contexto de la IA. (Inicio, búsqueda, receta guardada, confirmar eliminación)                                                                                                                                                                  | Recetario usable                             |
| **3. Cambios**           | Petición de cambio sobre una receta, cálculo de diferencias, marcas y «Deshacer». (Escribiendo un cambio, cambio en curso, cambios aplicados)                                                                                                                                                                                                                                                                      | Recetas ajustables                           |
| **4. Despensa y compra** | Despensa con categorías por IA, filtros y deslizar; marcado «por comprar» en las recetas; lista de la compra con fusión de duplicados y traspaso a la despensa; despensa en el contexto de la IA. (Despensa, compra y sus estados vacíos)                                                                                                                                                                          | Ciclo receta → compra → despensa             |
| **5. Semana**            | Vista semanal, asignar recetas, generar el menú, compra de la semana, «Hoy toca» en el inicio. (Semana y su estado vacío)                                                                                                                                                                                                                                                                                          | Planificación completa                       |
| **6. Cocina e imágenes** | Modo cocina con pantalla encendida, ingredientes por paso y temporizador; marcar como cocinada. Imagen generada por IA, regenerar y foto propia. (Modo cocina)                                                                                                                                                                                                                                                     | Experiencia completa                         |
| **7. Android**           | Bubblewrap, assetlinks, keystore, `android.yml`                                                                                                                                                                                                                                                                                                                                                                    | APK instalable desde Releases                |
| **8. Pulido**            | Offline completo y aviso de sin conexión, App Check, accesibilidad, rendimiento, movimiento reducido                                                                                                                                                                                                                                                                                                               | Versión 1.0                                  |

Notas sobre el orden:

- La fase 7 es independiente y puede adelantarse en cuanto la fase 0 esté desplegada.
- Las imágenes van tarde a propósito: dependen de verificar cuota y almacenamiento (sección 9) y el diseño funciona con el hueco vacío mientras tanto.
- Los cambios (fase 3) van separados de la generación porque el cálculo de diferencias es la parte más delicada; conviene tener antes recetas reales guardadas con las que probar.

## 9. Riesgos y puntos a verificar

- **Imágenes.** Los modelos de imagen de Gemini exigen el plan Blaze (documentación de Firebase, diciembre de 2026). Antes de la fase 6 hay que decidir si se activa, con una alerta de presupuesto, y comprobar cuánto cuesta y tarda cada imagen.
- **Compatibilidad con Angular 22.** AngularFire 21 no admite Angular 22 (comprobado el 2026-12-07): se usa directamente el SDK modular de Firebase envuelto en servicios propios.
- **Cuotas de Gemini.** La capa gratuita tiene límites por minuto y por día; suficiente para uso personal, pero conviene manejar el error de cuota con un mensaje claro.
- **Calidad del JSON.** Validar siempre la respuesta contra el esquema antes de guardarla y reintentar una vez si falla.
- **Tamaño del contexto.** Enviar resúmenes del historial, no recetas completas, para controlar coste y latencia.
- **App Check en TWA.** La TWA ejecuta la web en Chrome, por lo que se usa el proveedor web (reCAPTCHA Enterprise), no Play Integrity.
- **Clave de firma Android.** Copia de seguridad fuera de GitHub.
- **Temporizador en segundo plano.** En una PWA o TWA, el temporizador del modo cocina no puede avisar con fiabilidad si la app pasa a segundo plano o se bloquea el móvil. Se calcula desde la hora de inicio para que al volver sea correcto; si hace falta el aviso, la salida es Capacitor (sección 2).

## 10. Preguntas abiertas

1. ¿Imagen para todas las recetas generadas, o solo para las que se guardan?
2. ~~¿Cuándo se guarda una receta generada?~~ Decidido: se guarda sola al terminar.
3. ¿Se mantiene la función de preguntar a Simmer durante el modo cocina? Si se mantiene, falta diseñar la respuesta.
4. ~~El botón «Continuar con Google» debe seguir las normas de marca de Google.~~ Hecho: lleva el logotipo oficial.
5. ~~Qué muestra «Ver los 6 ingredientes» en la página de receta: desplegar la lista en el sitio o abrir una hoja.~~ Decidido: desplegar la lista en el sitio.
6. Almacenamiento de imágenes: subdocumento de Firestore o Cloud Storage, según lo que se verifique en la sección 9.
7. ~~Cómo se genera el menú semanal.~~ Decidido: primero títulos y la receta completa al confirmar cada hueco.
8. Identificador del paquete de Android (antes de la fase 7).
