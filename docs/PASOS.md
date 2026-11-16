# Simmer AI — Guía de pasos

> Complementa a [PLAN.md](PLAN.md). El plan dice qué se construye y por qué; esta guía dice en qué orden hacerlo. · Última actualización: 2026-11-12

Cómo usarla:

- Los pasos van en el orden en que conviene hacerlos. Cada bloque termina con una **comprobación**: no pases al siguiente hasta que se cumpla.
- Son indicaciones, no código. Los nombres de pantallas son los del lienzo «Simmer AI — Pantallas».
- Las consolas de Firebase y Google cambian de sitio las opciones con frecuencia, y los modelos y cuotas de Gemini también cambian. Donde pone **verifica**, consulta la documentación oficial en ese momento en lugar de fiarte de esta guía.

## Antes de empezar

1. **Herramientas en tu equipo.** Node en la versión LTS que pida Angular 22, Angular CLI, Firebase CLI y Git. El JDK y el SDK de Android solo hacen falta en la fase 7.
2. **Cuentas.** La cuenta de Google con la que usarás la app (será la propietaria en Firebase) y el repositorio en GitHub.
3. **Nombres que no se pueden cambiar después.** Decide ahora el identificador del proyecto de Firebase (define la URL `…web.app`), la región de Firestore y el identificador del paquete de Android (por ejemplo, un dominio invertido). Cambiarlos más tarde obliga a rehacer cosas.
4. **Iconos.** Se usa Material Symbols en estilo redondeado y sin relleno. El icono de la app es el orbe sobre el fondo oscuro; hay que exportarlo a 192 y 512 px y preparar la versión adaptable.

## Fase 0 — Base

### A. Proyecto Angular y repositorio

1. Crea el proyecto con Angular 22: componentes standalone, sin zone.js, con enrutado y sin renderizado en servidor.
2. Monta la estructura de carpetas del plan (`core`, `shared`, `features`) y una ruta de carga diferida vacía por cada funcionalidad.
3. Configura lint, formato y tests: `npm run lint`, `npm run format` y `npm test`. Para comprobar el formato sin cambiar archivos, usa `npm run format:check`.
4. Sube el primer commit a GitHub y protege la rama `main` para que solo entre código por pull request.

**Comprobación:** el proyecto arranca en local y lint, tests y build pasan sin errores.

### B. Proyecto de Firebase

5. Crea el proyecto en la consola de Firebase, en el plan gratuito (Spark). Analytics no hace falta.
6. Registra una app web y guarda su configuración en los archivos de entorno de Angular. Esa configuración es pública por diseño: lo que protege los datos son las reglas y App Check, no ocultarla.
7. En Authentication, activa el proveedor de Google y revisa los dominios autorizados (localhost y el dominio de Hosting).
8. Crea la base de datos de Firestore en modo producción, en una región europea. La región no se puede cambiar.
9. Inicializa Firebase en el repositorio con la CLI: Hosting (carpeta de salida del build y redirección de todas las rutas a `index.html`), reglas de Firestore y emuladores de Auth y Firestore para desarrollar en local. Así las reglas quedan versionadas.
10. Escribe las reglas: denegar todo por defecto y permitir leer y escribir solo bajo `users/{uid}` cuando el usuario autenticado sea ese `uid` y además sea el tuyo. Para conocer tu UID, inicia sesión una vez y cópialo de la consola de Authentication.

**Comprobación:** en el emulador o en el simulador de reglas, tu cuenta lee y escribe en su rama, y cualquier otra cuenta recibe permiso denegado en todo.

### C. Conexión de la app con Firebase

11. **Verifica** si AngularFire es compatible con Angular 22. Si no lo es, usa el SDK modular de Firebase envuelto en servicios propios. Decídelo ahora, porque afecta a todos los servicios posteriores.
12. Inicializa Firebase al arrancar la app y activa la caché persistente de Firestore con soporte para varias pestañas.
13. Crea el servicio de autenticación con el estado de sesión como señal, y una guarda que redirija a Entrar si no hay sesión.
14. Construye la pantalla **Entrar**. Usa inicio de sesión con ventana emergente; el flujo por redirección da problemas con el almacenamiento de terceros salvo que el dominio de autenticación sea el mismo que el de Hosting. Lo comprobarás otra vez dentro de la TWA en la fase 7.
15. Si entra una cuenta que no es la tuya, las reglas la bloquean: muestra un aviso claro y cierra la sesión.

**Comprobación:** inicias sesión, recargas y sigues dentro; con otra cuenta de Google ves el aviso y no accedes a nada.

### D. Base del diseño

16. Pasa los tokens del sistema de diseño a variables CSS globales: colores, radios, espacios y estilos de texto. Sirve desde la propia app, y no desde Google Fonts, la tipografía Manrope y los iconos de Material Symbols, para que funcionen sin conexión. Incluye solo los iconos que uses: la fuente completa pesa varios megas.
17. Crea un componente de icono que fije el estilo (redondeado, sin relleno, grosor y tamaño) y asigna a cada icono de las maquetas su equivalente en Material Symbols. Las maquetas usan iconos de trazo genéricos, así que alguno cambiará ligeramente de forma.
18. Construye los componentes base, en este orden porque cada uno usa los anteriores: botón (principal, redondo, de texto), chip, etiqueta de color, orbe (quieto y animado), campo de petición, estado vacío, aviso flotante (con un servicio para lanzarlo desde cualquier parte) y diálogo de confirmación.
19. Aplica los estados de interacción del sistema de diseño y respeta la preferencia de movimiento reducido.
20. Monta el armazón: barra superior con búsqueda y botón de usuario, pestañas abajo en móvil y arriba en escritorio, y la columna centrada de contenido. Deja las tres secciones como páginas vacías.
21. Construye el **menú de usuario** y guarda las preferencias por defecto en el documento `users/{uid}`.

**Comprobación:** compara cada componente con la pantalla «Estados de interacción» y con el sistema de diseño; navegas entre las tres secciones en móvil y escritorio; las preferencias se conservan al recargar.

### E. PWA

22. Añade el soporte de PWA de Angular (service worker y manifiesto).
23. Completa el manifiesto: nombre, nombre corto, modo independiente, color de tema y de fondo iguales al fondo de la app, e iconos de 192 y 512 px más uno adaptable (maskable). En el adaptable, el orbe debe caber en el círculo central que ocupa el 80 % del lienzo, porque Android recorta el resto.
24. Decide cómo se actualiza la app cuando hay versión nueva: lo más simple es avisar y recargar.

**Comprobación:** la auditoría de Lighthouse la da por instalable y la instalas en el móvil desde el navegador.

### F. Integración continua y despliegue

25. Crea `ci.yml`: instalar, lint, tests y build en cada pull request y push.
26. Crea `deploy-web.yml`: build de producción y despliegue a Hosting al llegar a `main`, y canal de vista previa en cada pull request. La CLI de Firebase puede generar la cuenta de servicio y guardarla como secreto de GitHub.

**Comprobación:** un cambio fusionado en `main` aparece publicado solo, y una pull request recibe su URL de vista previa.

**Resultado de la fase:** app vacía desplegada, con login, navegación y los componentes base.

## Fase 1 — Generación

Antes de empezar, decide la pregunta abierta 2 del plan: si una receta generada se guarda sola o al pulsar guardar.

### Configuración

1. Activa Firebase AI Logic en la consola y elige el proveedor que funciona en el plan gratuito. **Verifica** los límites por minuto y por día del modelo que vayas a usar.
2. Crea en Remote Config el parámetro con el nombre del modelo, con un valor por defecto también en el código.
3. Registra la app en App Check con el proveedor web y déjalo **sin exigir** todavía, solo en modo de supervisión. Para localhost usa un token de depuración que no debe subirse al repositorio. Se exigirá en la fase 8.

### Implementación

4. Define los tipos de receta y de pregunta a partir de la sección 6 del plan. Serán la única fuente para el esquema de la IA, Firestore y las pantallas.
5. Escribe el esquema de salida y las instrucciones de sistema: español, sistema métrico, la despensa no restringe, ingredientes por paso, descripción para la imagen, y cuándo preguntar en lugar de generar (como mucho dos o tres preguntas). **Pruébalo primero en Google AI Studio** con una decena de peticiones variadas antes de escribir nada en la app; es la forma más rápida de afinar.
6. Crea `RecipeAiService` con su interfaz propia y la implementación sobre AI Logic: respuesta en streaming, validación contra el esquema, un reintento si no valida, y traducción de los errores (cuota, red, respuesta inválida) a mensajes propios.
7. Modela el flujo como estados: en reposo, preguntando, generando, terminado y error, con cancelación. Las pantallas solo reflejan ese estado.
8. Construye las pantallas en el orden del flujo: envío desde el campo de petición, **Generando** (la lista de progreso avanza según llegan el título, los ingredientes y los pasos), **Simmer pregunta** y **Receta generada**.
9. Conecta los chips de preferencia y de sugerencia del inicio con los parámetros de la petición.
10. Guarda la receta en Firestore.
11. Conecta los errores con el aviso flotante: vuelve a la pantalla de origen, conserva el texto y ofrece reintentar.

**Comprobación:** diez peticiones distintas dan recetas válidas; una petición ambigua provoca una pregunta; detener funciona; sin red aparece el aviso con la petición intacta; la receta sigue ahí tras recargar.

## Fase 2 — Recetas guardadas

Antes de empezar, decide la pregunta abierta 6: qué hace «Ver los 6 ingredientes».

1. Crea el repositorio de recetas: lista en tiempo real, lectura, actualización y borrado.
2. Escribe la función de normalización de texto (minúsculas, sin tildes) y úsala para generar `searchText` al guardar. La misma función servirá para `nameKey` en la fase 4.
3. Construye el **Inicio** con la cuadrícula y su estado vacío. El bloque «Hoy toca» queda oculto hasta la fase 5.
4. Construye la **Receta guardada**: panel claro, selector de raciones con cantidades recalculadas al mostrar (define cómo redondear), favorita y valoración.
5. Añade el menú de opciones y el borrado con su diálogo de confirmación.
6. Construye la **Búsqueda** filtrando en memoria, con sus pantallas de resultados y de sin resultados.
7. Incluye en el contexto de la IA los títulos recientes, las favoritas, las valoraciones y las preferencias por defecto.

**Comprobación:** buscas por título, por cocina y por ingrediente; cambiar las raciones no modifica la receta guardada; tras generar varias recetas seguidas la IA no repite platos.

## Fase 3 — Cambios sobre una receta

1. Añade `refineRecipe` al servicio: envía la receta actual y la petición, y recibe la receta completa nueva o una pregunta.
2. Antes de aplicar el cambio, guarda la versión anterior en `lastChange`.
3. Escribe la función que compara dos versiones: ingredientes por `nameKey` (quitado, nuevo, cantidad distinta) y pasos por posición y texto. **Empieza por los tests** con casos reales; es la parte más delicada del proyecto y la que más compensa cubrir.
4. Construye las pantallas: **Escribiendo un cambio**, **Aplicando un cambio** y **Cambios aplicados**, con las marcas y «Deshacer».
5. Borra `lastChange` al guardar, al empezar a cocinar o al deshacer.

**Comprobación:** pides un cambio, ves marcado exactamente lo que cambió, deshaces y la receta queda idéntica a la original.

## Fase 4 — Despensa y compra

1. Termina la normalización para `nameKey` (singular y plural, tildes, espacios) con tests: «Tomates» y «tomate» deben coincidir.
2. Construye la **Despensa**: alta, borrado y autocompletado con ingredientes ya usados.
3. Añade la llamada a la IA que asigna categoría, admitiendo varios ingredientes a la vez. Sin conexión, guarda el ingrediente sin categoría y asígnala al volver.
4. Añade los chips de filtro y las acciones de cada fila: deslizar en móvil (define el umbral y da siempre una alternativa sin gesto) y botones en escritorio.
5. En la página de receta, calcula qué ingredientes faltan comparando con la despensa y muestra «+ Comprar».
6. Construye la **Compra**: alta manual, fusión de duplicados cuando coinciden `nameKey` y unidad, marcado, grupo «En el carro» y traspaso a la despensa.
7. Envía la despensa en el contexto de la IA, con la instrucción de que no limita, y conecta la sugerencia «Con lo que tengo».
8. Añade los estados vacíos de ambas listas.

**Comprobación:** recorres el ciclo completo: una receta marca lo que falta, lo mandas a la compra, lo marcas como comprado, pasa a la despensa y la receta deja de pedirlo.

## Fase 5 — Semana

Antes de empezar, decide cómo se genera el menú semanal: catorce recetas completas de una vez gastan mucha cuota. Una alternativa es que la IA proponga primero solo títulos y una línea por hueco, y generar cada receta completa al confirmarla o abrirla.

1. Implementa el cálculo del identificador de semana (semana ISO, empezando en lunes) y la navegación entre semanas.
2. Construye la **Semana**: tira de días en móvil y siete columnas en escritorio, con su estado vacío.
3. Permite asignar una receta a un hueco desde el propio hueco y desde el menú de opciones de la receta.
4. Añade `generateWeekPlan` al servicio, respetando preferencias y variando cocinas.
5. Añade «Compra de la semana», reutilizando la fusión de la fase 4.
6. Activa «Hoy toca» en el inicio y haz que borrar una receta la quite también de los planes.

**Comprobación:** planificas una semana a mano y otra con la IA, generas la compra de la semana sin duplicados y el inicio muestra la receta de hoy.

## Fase 6 — Modo cocina e imágenes

Antes de empezar, decide las preguntas abiertas 1, 3 y 7 del plan.

### Modo cocina

1. Construye la pantalla a pantalla completa con un paso por vista, la barra de tramos y la navegación entre pasos.
2. Añade los ingredientes del paso con casilla y el acceso a la lista completa.
3. Añade el temporizador. Calcula el tiempo restante a partir de la hora de inicio, no contando intervalos, para que no se desajuste si la pantalla se apaga; avisa con sonido o vibración.
4. Mantén la pantalla encendida con la API Wake Lock y vuelve a pedirla cuando la app regrese a primer plano.
5. Al terminar, marca la receta como cocinada y ofrece quitar de la despensa lo que se haya agotado.

### Imágenes

6. **Verifica** qué modelo de imagen está disponible con AI Logic, su cuota y si entra en el plan gratuito. Con eso decide dónde se guardan (subdocumento de Firestore o Cloud Storage, que puede exigir el plan de pago).
7. Fija el estilo visual en las instrucciones de la imagen (encuadre, luz, fondo) y pruébalo con varias recetas hasta que encajen entre sí y con el diseño oscuro.
8. Genera la imagen después de mostrar la receta, con el hueco en gris mientras tanto.
9. Comprime en el cliente antes de guardar. Guarda además una miniatura muy pequeña dentro del propio documento de la receta, para que la cuadrícula del inicio no tenga que leer un subdocumento por tarjeta.
10. Añade «Regenerar la imagen» y «Usar una foto propia», con la misma compresión.

**Comprobación:** cocinas una receta entera con el móvil sin que se apague la pantalla y con el temporizador correcto; las imágenes aparecen en la receta y en la cuadrícula, y siguen ahí sin conexión.

## Fase 7 — Android

Puede adelantarse en cuanto la fase 0 esté desplegada.

1. Comprueba que la PWA publicada pasa la auditoría de instalación y que el manifiesto está completo.
2. En tu equipo, una sola vez: inicializa Bubblewrap apuntando al manifiesto publicado, con el identificador de paquete decidido al principio. Sube al repositorio el archivo de configuración que genera.
3. Crea el keystore de firma y **guarda una copia fuera de GitHub**. Si se pierde, las actualizaciones obligan a desinstalar la app.
4. Publica `assetlinks.json` en `/.well-known/` desde Hosting, con la huella SHA-256 del keystore, y valídalo con la herramienta de Digital Asset Links de Google.
5. Compila el APK en local e instálalo en el móvil.
6. Guarda en GitHub Secrets el keystore en base64, sus contraseñas y el alias.
7. Crea `android.yml`: al publicar una etiqueta de versión, prepara el JDK y el SDK, compila con Bubblewrap sin preguntas interactivas, firma y adjunta el APK a una release. Cada versión necesita un código de versión mayor que el anterior.

**Comprobación:** el APK instalado se abre sin barra de navegador, el inicio de sesión con Google funciona dentro de la app y una etiqueta nueva produce una release con su APK.

## Fase 8 — Pulido

1. Revisa pantalla por pantalla el comportamiento sin conexión: qué se ve, qué se puede editar y qué queda desactivado. Añade el aviso de sin conexión.
2. Activa la exigencia de App Check y comprueba que la web y la TWA siguen funcionando.
3. Repasa la accesibilidad: foco visible, etiquetas en los botones de icono, contraste, zonas táctiles y movimiento reducido.
4. Repasa el rendimiento: tamaño del paquete inicial, carga diferida y peso de las imágenes.
5. Revisa las reglas de seguridad una última vez y los mensajes de error de cuota.

**Resultado:** versión 1.0.

## Dónde va cada clave

| Qué | Dónde | Secreto |
|---|---|---|
| Configuración web de Firebase | Archivos de entorno, en el repositorio | No |
| Clave de sitio de reCAPTCHA (App Check) | Archivos de entorno, en el repositorio | No |
| UID del propietario | Reglas de Firestore, en el repositorio | No |
| Clave de la API de Gemini | En ningún sitio de la app: AI Logic la gestiona en Firebase | Sí |
| Token de depuración de App Check | Solo en tu equipo, fuera del repositorio | Sí |
| Cuenta de servicio para desplegar | GitHub Secrets | Sí |
| Keystore de Android, contraseñas y alias | GitHub Secrets y una copia fuera de GitHub | Sí |

## Decisiones pendientes y cuándo hacen falta

| Decisión | Antes de |
|---|---|
| Botón de Google según sus normas de marca | Fase 0, bloque C |
| Cuándo se guarda una receta generada | Fase 1 |
| Qué hace «Ver los 6 ingredientes» | Fase 2 |
| Cómo se genera el menú semanal | Fase 5 |
| Imagen para todas las recetas o solo las guardadas | Fase 6 |
| Preguntar a Simmer en el modo cocina | Fase 6 |
| Dónde se guardan las imágenes | Fase 6 |
