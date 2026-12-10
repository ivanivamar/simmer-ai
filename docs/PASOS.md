# Simmer AI — Guía de pasos

> Complementa a [PLAN.md](PLAN.md). El plan dice qué se construye y por qué; esta guía dice en qué orden y quién hace cada paso. · Última actualización: 2026-12-10

Cómo usarla:

- Los pasos van en el orden en que conviene hacerlos. Cada bloque termina con una **comprobación**: no se pasa al siguiente hasta que se cumpla.
- **[Iván]** marca las acciones con su cuenta, sus consolas o sus dispositivos. El resto (código, configuración versionada, tests y workflows) lo hace Claude.
- **✓** marca lo que ya está hecho según el repositorio.
- Los nombres de pantallas son los del lienzo «Simmer AI — Pantallas».
- Las consolas de Firebase y Google cambian de sitio las opciones, y los modelos y cuotas de Gemini también cambian. Donde pone **verificar**, se consulta la documentación oficial en ese momento en lugar de fiarse de esta guía.

## Estado actual

Según el repositorio (`ivanivamar/simmer-ai`, 2026-12-07):

- Proyecto Angular 22 creado con Sass, ESLint, Prettier y Vitest, y scripts `lint`, `format`, `format:check` y `test`.
- Proyecto de Firebase `simmer-ai` enlazado, con Firestore en `eur3`, reglas que lo deniegan todo, Hosting apuntando a la salida del build y el proveedor de Google configurado.
- La página de inicio es todavía la de ejemplo de Angular.

Lo hecho en las consolas (facturación, dominios autorizados, estado real de Auth) no se ve desde el repositorio; se confirma en el bloque B.

## Antes de empezar

1. ✓ **[Iván]** Node LTS, Angular CLI, Firebase CLI y Git en el PC. El JDK y el SDK de Android solo hacen falta en la fase 7.
2. ✓ **[Iván]** Cuenta de Google propietaria del proyecto de Firebase y repositorio en GitHub.
3. ✓ Identificador del proyecto de Firebase (`simmer-ai`) y región de Firestore (`eur3`). Falta acordar el identificador del paquete de Android (un dominio invertido) antes de la fase 7.
4. **Iconos:** Material Symbols en estilo redondeado y sin relleno. Icono de la app: el orbe sobre el fondo oscuro.

## Fase 0 — Base

### A. Proyecto Angular y repositorio

1. ✓ Proyecto creado con Angular 22: componentes standalone, sin zone.js, con enrutado y sin renderizado en servidor.
2. ✓ Estructura `features/` con una ruta de carga diferida por sección (`/recetas`, `/despensa`, `/despensa/compra`, `/semana`) en lugar de la página de ejemplo. Las carpetas `core/` y `shared/` se crean con su primer archivo.
3. ✓ Lint, formato y tests: `npm run lint`, `npm run format` y `npm test`. Para comprobar el formato sin cambiar archivos, `npm run format:check`.
4. ✓ `.github/copilot-instructions.md` con las convenciones del proyecto, para que cualquier asistente que se use en el repositorio siga las mismas.
5. **[Iván]** Proteger la rama `main` en GitHub para que solo entre código por pull request.

**Comprobación:** el proyecto arranca en local y lint, formato, tests y build pasan sin errores.

### B. Proyecto de Firebase

6. ✓ **[Iván]** Confirmar en la consola que el proyecto está en el plan gratuito (Spark), que Authentication tiene activo el proveedor de Google y que entre los dominios autorizados están `localhost` y el dominio de Hosting.
7. ✓ **[Iván]** Registrar una app web en el proyecto y pasar a Claude su configuración. Esa configuración es pública por diseño: lo que protege los datos son las reglas y App Check.
8. ✓ Completar `firebase.json`: redirección de todas las rutas a `index.html` en Hosting y emuladores de Auth y Firestore para desarrollar en local.
9. ✓ Escribir las reglas: denegar todo por defecto y permitir leer y escribir solo bajo `users/{uid}` cuando el usuario sea ese `uid` y además sea el propietario. Con tests de reglas sobre el emulador (`npm run test:rules`, necesita Java). Hasta el paso 10 el UID del propietario es un marcador, así que nadie puede entrar.
10. ✓ UID del propietario fijado en `src/app/core/auth/owner.ts` y en `firestore.rules`; un test comprueba que coinciden. Reglas desplegadas.

**Comprobación:** los tests de reglas pasan: el propietario lee y escribe en su rama y cualquier otra cuenta recibe permiso denegado.

### C. Conexión de la app con Firebase

11. ✓ AngularFire 21 no admite Angular 22 ni TypeScript 6 (comprobado el 2026-12-07), así que se usa el SDK modular de Firebase envuelto en servicios propios.
12. ✓ Inicializar Firebase al arrancar la app y activar la caché persistente de Firestore con soporte para varias pestañas. Firestore va en su propio servicio para no cargarlo en la pantalla de entrada.
13. ✓ Crear el servicio de autenticación con el estado de sesión como señal, y una guarda que redirija a Entrar si no hay sesión.
14. ✓ Construir la pantalla **Entrar** con inicio de sesión por ventana emergente. El botón lleva el logotipo oficial de Google, como piden sus normas de marca. Se comprobará otra vez dentro de la TWA en la fase 7.
15. ✓ Si entra una cuenta que no es la del propietario, mostrar un aviso claro con la opción de cerrar sesión o usar otra cuenta.

**Comprobación:** **[Iván]** inicias sesión, recargas y sigues dentro; con otra cuenta de Google ves el aviso y no accedes a nada.

### D. Base del diseño

16. ✓ Pasar los tokens del sistema de diseño a variables CSS globales: colores, radios, espacios y estilos de texto. Servir desde la propia app, y no desde Google Fonts, Manrope y Material Symbols, para que funcionen sin conexión, incluyendo solo los iconos que se usan. Tokens en `src/styles/_tokens.sass`, estilos de texto como mixins en `_type.sass` y estados de interacción en `_states.sass`.
17. ✓ Crear un componente de icono que fije el estilo (redondeado, sin relleno, grosor y tamaño) y asignar a cada icono de las maquetas su equivalente en Material Symbols. La lista está en `scripts/build-icons.mjs`; `npm run icons` regenera `icons.ts`.
18. Construir los componentes base, en este orden porque cada uno usa los anteriores: ✓ botón (principal, redondo, suave, de texto), ✓ chip, ✓ etiqueta de color, ✓ orbe (quieto y animado), ✓ campo de petición, ✓ estado vacío, ✓ aviso flotante (con un servicio para lanzarlo desde cualquier parte) y ✓ diálogo de confirmación. En desarrollo se ven todos en `/dev/componentes`.
19. ✓ Aplicar los estados de interacción del sistema de diseño y respetar la preferencia de movimiento reducido.
20. ✓ Montar el armazón: barra superior con búsqueda y botón de usuario, pestañas abajo en la disposición móvil y arriba en la de escritorio, y la columna centrada de contenido. La búsqueda y el campo de petición aún no hacen nada: llegan en las fases 2 y 1; el campo avisa de ello al enviar. En desarrollo, `/dev/armazon` lo enseña con una sesión ficticia.
21. ✓ Construir el **menú de usuario** y guardar las preferencias por defecto en el campo `preferences` de `users/{uid}`.
22. ✓ Comparar cada componente y el armazón con las maquetas mediante capturas en un navegador, en ancho móvil y de escritorio.

**Comprobación:** **[Iván]** revisas las capturas frente a la pantalla «Estados de interacción» y el sistema de diseño; navegas entre las tres secciones en el móvil y en el PC; las preferencias se conservan al recargar.

### E. PWA

23. ✓ Añadir el soporte de PWA de Angular (service worker y manifiesto).
24. ✓ Completar el manifiesto: nombre, nombre corto, modo independiente, color de tema y de fondo iguales al fondo de la app, e iconos de 192 y 512 px más uno adaptable (maskable) con el orbe dentro del círculo central que ocupa el 80 % del lienzo.
25. ✓ Avisar cuando hay versión nueva y recargar al aceptarlo.

**Comprobación:** ✓ Chrome no da errores de instalación, el service worker controla la página y carga sin conexión (comprobado sobre el build de producción); **[Iván]** la instalas en Windows desde Edge o Chrome y se abre en su propia ventana.

### F. Integración continua y despliegue

26. ✓ Crear `ci.yml`: instalar, lint, formato, tests (incluidos los de reglas) y build en cada pull request y push.
27. ✓ Crear `deploy-web.yml`: build de producción y despliegue a Hosting cuando CI pasa en `main`; también se puede lanzar a mano desde Actions. Sin canales de vista previa por ahora: el inicio de sesión con Google no funcionaría en sus dominios sin autorizarlos uno a uno.
28. ✓ **[Iván]** Crear la cuenta de servicio para el despliegue y guardarla en GitHub Secrets como `FIREBASE_SERVICE_ACCOUNT_SIMMER_AI`. La forma más corta es `firebase init hosting:github`: crea la cuenta y el secreto; después se borran los dos workflows `firebase-hosting-*.yml` que genera, porque ya está `deploy-web.yml`. Las reglas de Firestore se siguen desplegando a mano con `firebase deploy --only firestore:rules`.

**Comprobación:** ✓ un push a `main` con CI en verde aparece publicado solo en `https://simmer-ai.web.app`.

**Resultado de la fase (✓ 2026-12-07):** app vacía desplegada, con login, navegación y los componentes base, instalada en Windows.

## Fase 1 — Generación

Decidido: la receta generada se guarda sola al terminar (pregunta abierta 2 del plan).

### Configuración

1. ✓ **[Iván]** Activar Firebase AI Logic en la consola (menú **AI Logic → Empezar**) con el proveedor **Gemini Developer API**, que funciona en el plan gratuito. El modelo por defecto es `gemini-3.8-flash` (según la documentación de Firebase en diciembre de 2026, no exige facturación).
2. Opcional, **[Iván]**: crear en Remote Config el parámetro `recipe_model` (texto) para cambiar de modelo sin publicar. Si no existe, se usa `gemini-3.8-flash`.
3. ✓ **[Iván]** App Check: desde el 2 de noviembre de 2026 Firebase lo exige para AI Logic en todos los proyectos, así que se adelantó a esta fase. App web registrada con una clave de Fraud Defense (antes reCAPTCHA Enterprise; clave de sitio en `firebase-config.ts`) y API **Firebase AI Logic** en «Aplicar», sin protección contra repeticiones. En local (`ng serve`) se registra el token de depuración que sale en la consola.

**Problemas encontrados al ponerla en marcha (2026-12-08/10)** — el aviso de error de la app ya los distingue:

| Error                                                       | Causa                                                                                                                                             | Solución                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 401 «App Check token is invalid»                            | App Check exigido y la app sin token                                                                                                              | Paso 3                                                                                        |
| 403 «Permission denied on the service» (`firebasevertexai`) | AI Logic sin activar del todo o con App Check sin aplicar                                                                                         | Paso 1 y aplicar App Check en AI Logic                                                        |
| 429 «Gemini Developer API is overloaded»                    | Gemini saturado; no es la cuota propia                                                                                                            | Pasajero: la app reintenta dos veces. Si se repite, otro modelo con `recipe_model`            |
| 429 «prepayment credits are depleted»                       | El proyecto quedó con facturación de prepago sin saldo (Google migró las cuentas a prepago en octubre de 2026) y no vuelve solo al nivel gratuito | Desactivar la facturación del proyecto para volver al nivel gratuito, o recargar en AI Studio |

### Implementación

4. ✓ Definir los tipos de receta y de pregunta a partir de la sección 6 del plan. Serán la única fuente para el esquema de la IA, Firestore y las pantallas.
5. ✓ Escribir el esquema de salida y las instrucciones de sistema: español, sistema métrico, la despensa no restringe, ingredientes por paso, descripción para la imagen, y cuándo preguntar en lugar de generar (como mucho dos o tres preguntas). Las pruebas con peticiones reales se hacen desde la app, porque el entorno de Claude no llega a la API de Gemini.
6. ✓ Crear `RecipeAi` con su interfaz propia y la implementación sobre AI Logic: respuesta en streaming, validación contra el esquema, un reintento si no valida, y traducción de los errores (cuota, red, respuesta inválida) a mensajes propios.
7. ✓ Modelar el flujo como estados: en reposo, preguntando, generando, terminado y error, con cancelación. Las pantallas solo reflejan ese estado.
8. ✓ Construir las pantallas en el orden del flujo: envío desde el campo de petición, **Generando** (la lista de progreso avanza según llegan el título, los ingredientes y los pasos), **Simmer pregunta** y **Receta generada**.
9. ✓ Conectar los chips de preferencia y de sugerencia del inicio con los parámetros de la petición.
10. ✓ Guardar la receta en Firestore, en `users/{uid}/recipes`, y abrirla en `/recetas/:id`. El inicio la lista de forma provisional hasta la cuadrícula de la fase 2.
11. ✓ Conectar los errores con el aviso flotante: vuelve a la pantalla de origen, conserva el texto y ofrece reintentar.

**Comprobación:** **[Iván]** diez peticiones distintas dan recetas válidas; una petición ambigua provoca una pregunta; detener funciona; sin red aparece el aviso con la petición intacta; la receta sigue ahí tras recargar.

## Fase 2 — Recetas guardadas

Decidido: «Ver los 6 ingredientes» despliega la lista en el sitio (pregunta abierta 5 del plan).

1. ✓ Crear el repositorio de recetas: lista en tiempo real, lectura, actualización y borrado.
2. ✓ Escribir la función de normalización de texto (minúsculas, sin tildes) con tests y usarla para generar `searchText` al guardar. La misma servirá para `nameKey` en la fase 4.
3. ✓ Construir el **Inicio** con la cuadrícula y su estado vacío. El bloque «Hoy toca» queda oculto hasta la fase 5. La cuadrícula enseña todas las recetas; el enlace «Ver las N» de la maqueta no hace falta mientras no haya un tope.
4. ✓ Construir la **Receta guardada**: panel claro, selector de raciones con cantidades recalculadas al mostrar, favorita y valoración. Con más de cinco ingredientes se ven cuatro y «Ver los N ingredientes» despliega el resto. Mantiene la cabecera de las pantallas de foco; la cabecera con la imagen a sangre de la maqueta llega con las imágenes en la fase 6.
5. ✓ Añadir el menú de opciones y el borrado con su diálogo de confirmación. De momento el menú solo tiene «Eliminar la receta»; el resto de opciones llegan con sus fases.
6. ✓ Construir la **Búsqueda** filtrando en memoria, con sus pantallas de resultados y de sin resultados.
7. ✓ Incluir en el contexto de la IA los títulos recientes, las favoritas, las valoraciones y las preferencias por defecto.

**Comprobación:** **[Iván]** buscas por título, por cocina y por ingrediente; cambiar las raciones no modifica la receta guardada; tras generar varias recetas seguidas, la IA no repite platos.

## Fase 3 — Cambios sobre una receta

1. ✓ Añadir `refineRecipe` al servicio: envía la receta actual y la petición, y recibe la receta completa nueva o una pregunta. Las instrucciones piden no tocar lo que no cambia, para que la comparación marque solo lo pedido.
2. ✓ Guardar la versión anterior en `lastChange` antes de aplicar el cambio (en la misma escritura). Si Simmer devuelve la receta igual, no se guarda nada y se avisa.
3. ✓ Escribir la comparación entre dos versiones: ingredientes por `nameKey` (quitado, nuevo, cantidad distinta) y pasos por posición y texto. **Empezar por los tests** con casos reales; es la parte más delicada del proyecto. `nameKey` se calcula con `ingredientKey` (sin tildes y en singular); las cantidades se comparan por ración y 0,5 kg cuenta igual que 500 g.
4. ✓ Construir **Escribiendo un cambio**, **Aplicando un cambio** y **Cambios aplicados**, con las marcas y «Deshacer». El botón «Cocinar» de la maqueta llega con el modo cocina en la fase 6.
5. ✓ Borrar `lastChange` al deshacer o al dar el cambio por bueno con la × del aviso (la receta ya está guardada, así que esa × hace de «guardar»). Al empezar a cocinar se borrará en la fase 6.

**Comprobación:** **[Iván]** pides un cambio, ves marcado exactamente lo que cambió, deshaces y la receta queda idéntica a la original.

## Fase 4 — Despensa y compra

1. ✓ Completar la normalización para `nameKey` (singular y plural, tildes, espacios) con tests: «Tomates» y «tomate» deben coincidir. Se reutiliza `ingredientKey` de la fase 3.
2. ✓ Construir la **Despensa**: alta, borrado y autocompletado con ingredientes ya usados. El autocompletado es la lista nativa del navegador (`datalist`) con los ingredientes de tus recetas que aún no tienes.
3. ✓ Añadir la llamada a la IA que asigna categoría a varios ingredientes a la vez. Sin conexión, el ingrediente se guarda sin categoría y se asigna al volver. Las altas seguidas se agrupan en una sola llamada (espera de 800 ms). Si falla, se reintenta con el evento `online`.
4. ✓ Añadir los chips de filtro y las acciones de cada fila: deslizar en la disposición móvil (con una alternativa sin gesto) y botones en la de escritorio. La alternativa sin gesto es tocar la fila: enseña «Comprar» y «Quitar». Quitar se puede deshacer desde el aviso.
5. ✓ En la página de receta, calcular qué ingredientes faltan comparando con la despensa y mostrar «+ Comprar». La despensa cubre también las variedades («arroz» vale para «arroz basmati», pero «leche» no vale para «leche de coco»). Lo que ya está en la lista sale como «En la lista».
6. ✓ Construir la **Compra**: alta manual, fusión de duplicados cuando coinciden `nameKey` y unidad, marcado, grupo «En el carro» y traspaso a la despensa. Cada fila tiene además una × para quitarla. Debajo del nombre aparece la receta de la que viene.
7. ✓ Incluir la despensa en el contexto de la IA, con la instrucción de que no limita, y conectar la sugerencia «Con lo que tengo». La despensa también va en el contexto al pedir un cambio sobre una receta.
8. ✓ Añadir los estados vacíos de ambas listas. La despensa vacía ofrece básicos con un toque. «Ver la semana» lleva a la sección Semana, que llega en la fase 5.

**Comprobación:** **[Iván]** recorres el ciclo completo: una receta marca lo que falta, lo mandas a la compra, lo marcas como comprado, pasa a la despensa y la receta deja de pedirlo. Lo que haces en el móvil aparece en el PC.

## Fase 5 — Semana

Decidido (pregunta abierta 7): primero Simmer propone títulos para los huecos libres y cada receta completa se escribe al confirmarla.

1. ✓ Calcular el identificador de semana (semana ISO, empezando en lunes) y la navegación entre semanas.
2. ✓ Construir la **Semana**: tira de días en la disposición móvil y siete columnas en la de escritorio, con su estado vacío.
3. ✓ Permitir asignar una receta a un hueco desde el propio hueco y desde el menú de opciones de la receta («Añadir a la semana», los próximos catorce días).
4. ✓ Añadir `proposeMenu` al servicio (títulos, descripción y cocina por hueco, respetando preferencias y variando cocinas) y «Preparar la receta» / «Preparar todas», que escriben cada receta sin preguntas y la dejan en su hueco.
5. ✓ Añadir «Compra de la semana», reutilizando la fusión de la fase 4: suma el mismo ingrediente de varias recetas, no añade lo que hay en la despensa y no duplica si se pulsa dos veces.
6. ✓ Activar «Hoy toca» en el inicio (la comida hasta las 16:00, después la cena) y hacer que borrar una receta la quite también de los planes.

**Comprobación:** **[Iván]** planificas una semana a mano y otra con la IA, generas la compra de la semana sin duplicados y el inicio muestra la receta de hoy.

## Fase 6 — Modo cocina e imágenes

Antes de empezar, **[Iván]** decide las preguntas abiertas 1, 3 y 6 del plan.

### Modo cocina

1. Construir la pantalla con un paso por vista, la barra de tramos y la navegación entre pasos, también con teclado.
2. Añadir los ingredientes del paso con casilla y el acceso a la lista completa.
3. Añadir el temporizador, calculando el tiempo restante desde la hora de inicio para que no se desajuste si la app pasa a segundo plano, con aviso por sonido o vibración mientras está en primer plano.
4. Mantener la pantalla encendida con la API Wake Lock y volver a pedirla cuando la app regrese a primer plano.
5. Al terminar, marcar la receta como cocinada y ofrecer quitar de la despensa lo que se haya agotado.

### Imágenes

6. **Verificar** qué modelo de imagen está disponible con AI Logic, su cuota y si entra en el plan gratuito. Con eso se decide dónde se guardan: subdocumento de Firestore o Cloud Storage, que puede exigir el plan de pago.
7. Fijar el estilo visual en las instrucciones de la imagen (encuadre, luz, fondo) y probarlo con varias recetas hasta que encajen entre sí y con el diseño oscuro.
8. Generar la imagen después de mostrar la receta, con el hueco en gris mientras tanto.
9. Comprimir en el cliente antes de guardar, y guardar además una miniatura muy pequeña en el documento de la receta para la cuadrícula del inicio.
10. Añadir «Regenerar la imagen» y «Usar una foto propia», con la misma compresión.

**Comprobación:** **[Iván]** cocinas una receta entera con el móvil sin que se apague la pantalla y con el temporizador correcto; las imágenes aparecen en la receta y en la cuadrícula, y siguen ahí sin conexión.

## Fase 7 — Android

Puede adelantarse en cuanto la fase 0 esté desplegada.

1. Comprobar que la PWA publicada pasa la auditoría de instalación y que el manifiesto está completo.
2. **[Iván]** Acordar el identificador del paquete de Android.
3. Inicializar Bubblewrap apuntando al manifiesto publicado y subir al repositorio el archivo de configuración que genera.
4. **[Iván]** Generar el keystore de firma (Claude da el comando exacto) y **guardar una copia fuera de GitHub**. Si se pierde, las actualizaciones obligan a desinstalar la app.
5. Publicar `assetlinks.json` en `/.well-known/` desde Hosting con la huella SHA-256 del keystore, y validarlo con la herramienta de Digital Asset Links de Google.
6. **[Iván]** Guardar en GitHub Secrets el keystore en base64, sus contraseñas y el alias.
7. Crear `android.yml`: al publicar una etiqueta de versión, preparar el JDK y el SDK, compilar con Bubblewrap sin preguntas interactivas, firmar y adjuntar el APK a una release. Cada versión sube el código de versión.

**Comprobación:** **[Iván]** instalas el APK de la release; se abre sin barra de navegador y el inicio de sesión con Google funciona dentro de la app.

## Fase 8 — Pulido

1. Revisar pantalla por pantalla el comportamiento sin conexión: qué se ve, qué se puede editar y qué queda desactivado. Añadir el aviso de sin conexión.
2. ✓ **[Iván]** Activar la exigencia de App Check (adelantado a la fase 1); falta comprobar que la PWA de Windows y la TWA siguen funcionando.
3. Repasar la accesibilidad: foco visible, etiquetas en los botones de icono, contraste, zonas táctiles y movimiento reducido.
4. Repasar el rendimiento: tamaño del paquete inicial, carga diferida y peso de las imágenes.
5. Revisar las reglas de seguridad una última vez y los mensajes de error de cuota.

**Resultado:** versión 1.0.

## Dónde va cada clave

| Qué                                      | Dónde                                                       | Secreto |
| ---------------------------------------- | ----------------------------------------------------------- | ------- |
| Configuración web de Firebase            | Archivos de entorno, en el repositorio                      | No      |
| Clave de sitio de reCAPTCHA (App Check)  | Archivos de entorno, en el repositorio                      | No      |
| UID del propietario                      | Reglas de Firestore, en el repositorio                      | No      |
| Clave de la API de Gemini                | En ningún sitio de la app: AI Logic la gestiona en Firebase | Sí      |
| Token de depuración de App Check         | Solo en el equipo de desarrollo, fuera del repositorio      | Sí      |
| Cuenta de servicio para desplegar        | GitHub Secrets                                              | Sí      |
| Keystore de Android, contraseñas y alias | GitHub Secrets y una copia fuera de GitHub                  | Sí      |

## Decisiones pendientes y cuándo hacen falta

| Decisión                                                              | Antes de |
| --------------------------------------------------------------------- | -------- |
| Cuándo se guarda una receta generada                                  | Fase 1   |
| ~~Qué hace «Ver los 6 ingredientes»~~ Decidido: desplegar en el sitio | Fase 2   |
| ~~Cómo se genera el menú semanal~~ Decidido: títulos y luego receta   | Fase 5   |
| Imagen para todas las recetas o solo las guardadas                    | Fase 6   |
| Preguntar a Simmer en el modo cocina                                  | Fase 6   |
| Dónde se guardan las imágenes                                         | Fase 6   |
| Identificador del paquete de Android                                  | Fase 7   |
