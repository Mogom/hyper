# Hyper | Informe de evolución

**Rango:** `890a332` → `65bea17`
**Periodo:** 4 nov 2026 – 10 dic 2026
**Commit final:** `65bea17ee291ea4a3ca91ad2c051eb6af1cd5bc8` · `optimization`

> Hyper mantiene su alcance como terminal de escritorio extensible. El trabajo del rango se concentra en modernizar Electron y React/Redux, estabilizar instalación y arranque, y reducir renders innecesarios en los grupos de terminal.

## Resumen

| Indicador                      |                                                   Resultado |
| ------------------------------ | ----------------------------------------------------------: |
| Commits en el rango            |                                                           8 |
| Archivos modificados           |                                                          39 |
| Cambios totales                |                           +1.602 / -1.484 líneas; neto +118 |
| Código fuente                  |                   29 archivos; +193 / -90 líneas; neto +103 |
| Lockfiles                      |                        +1.214 / -1.362 líneas de resolución |
| Archivos nuevos en HEAD        |        agente, pin Node, prueba, tipos React y este informe |
| Plataformas configuradas en CI |                    Windows, macOS, Linux y builds ARM Linux |
| Perfil de recursos medido      | No hay benchmark comparable de CPU/RAM entre ambos extremos |

El rango añade 118 líneas netas. La mayor parte de la churn de dependencias está en los lockfiles (`+1.214 / -1.362` líneas de resolución); los cinco archivos nuevos del último commit añaden documentación, pruebas y configuración, no funcionalidades de terminal equivalentes a una reescritura de producto.

## Cronología

| Commit     | Cambio principal                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `bc537076` | Hace opcional la instalación de DevTools en desarrollo y evita que un fallo al descargarlas interrumpa el inicio.               |
| `90cf6a21` | Actualiza Electron y sus herramientas; adapta tipos de ventanas, updater, menús y compatibilidad de `@electron/remote`.         |
| `9c8f6bb5` | Alinea ESLint con `typescript-eslint` 8, incorpora el comando `pnpm start` y actualiza las supresiones de reglas.               |
| `17546784` | Ajusta reglas de ESLint para la nueva versión del plugin de TypeScript.                                                         |
| `4ed6a890` | Corrige incompatibilidades de lint en menús y updater.                                                                          |
| `d48c5923` | Agrega la instalación de Electron al flujo `postinstall`.                                                                       |
| `93371c58` | Fija Node 24, actualiza React/Redux, corrige el empaquetado del renderer y memoiza la selección de grupos de terminal.          |
| `65bea17`  | Incorpora `.nvmrc`, el agente de mantenimiento, prueba del selector memoizado y tipos JSX para React 19; versiona este informe. |

## Versiones

| Componente                        |     Base `890a332` |      HEAD `65bea17` |
| --------------------------------- | -----------------: | ------------------: |
| Node en CI                        |             `18.x` |           `24.24.0` |
| Electron                          |          `22.3.25` |            `45.6.1` |
| Electron Builder                  |         `^24.13.3` |           `26.18.0` |
| `electron-mksnapshot`             |           `29.3.0` |            `45.6.1` |
| `@electron/rebuild`               |           `^3.6.0` |            `^4.2.1` |
| `node-pty`                        |            `1.0.0` |             `1.1.0` |
| TypeScript                        |            `5.4.5` |             `5.9.3` |
| React / ReactDOM                  |           `18.2.0` |            `19.3.1` |
| React Redux                       |            `8.1.3` |             `9.3.1` |
| Redux / redux-thunk               |  `4.2.1` / `2.4.2` |   `5.0.1` / `3.1.0` |
| Tipos de Node                     |         `18.19.31` |           `24.19.4` |
| `typescript-eslint` parser/plugin | `6.21.0` / `7.0.0` | `8.75.0` / `8.75.0` |

Las versiones de runtime de Electron y React/Redux se declaran tanto en el paquete raíz como en `app/`, para que el renderer y la aplicación empaquetada usen el mismo conjunto.

El commit final fija explícitamente Node `24.24.0` en `.nvmrc`, además de los `engines` de los manifiestos y la matriz de CI. Así, entorno local, paquetes y GitHub Actions comparten una referencia exacta; el job ARM descarga la distribución indicada por `NODE_VERSION` en vez de mantener una versión aparte.

## Cambios de producto y plataforma

- **Arranque y distribución:** el flujo de instalación ahora obtiene Electron, genera snapshots y reconstruye dependencias nativas; se corrigió además el acceso a módulos relativos usado por `@electron/remote`.
- **Electron 45:** los comandos y menús usan `BaseWindow` donde la API ya no garantiza un `BrowserWindow`; se ajustaron eventos de actualización y el menú del Dock.
- **Plugins:** las respuestas IPC de `child_process.exec` y `execFile` normalizan `stdout` y `stderr` a texto.
- **DevTools:** su instalación durante desarrollo requiere `HYPER_INSTALL_DEVTOOLS=1`; los errores de descarga quedan registrados sin bloquear la ventana. La integración Redux usa la extensión global si está disponible y recurre a `compose` normal si no.
- **Snapshots V8:** React, ReactDOM y React Redux se excluyen del snapshot para evitar compartir estado interno entre contextos del renderer.
- **Compatibilidad de clipboard:** se conservó el acceso síncrono heredado para rutas macOS/Windows. El propio código marca esas rutas como no verificadas en esas plataformas.
- **Tipos React 19:** `ReactChild` ya no está disponible y algunas declaraciones de dependencias esperan el namespace global `JSX`; el proyecto usa `ReactNode` y una declaración de compatibilidad local para mantener el chequeo TypeScript.
- **Agente del repositorio:** `.github/agents/hyper-maintainer.agent.md` define una persona para el mantenimiento de Hyper, con límites para `node-pty`, artefactos generados, lockfiles y validaciones.

### Diagnóstico de la ventana negra

Durante la actualización se reprodujo el síntoma en Electron y se siguieron las excepciones de consola por etapas:

1. Las rutas externalizadas de `react-redux`, `redux` y `redux-thunk` todavía apuntaban a directorios `lib/` que ya no existen en sus versiones nuevas.
2. Aunque las rutas de paquete se corrigieron, el renderer no encontraba esos módulos en `target/`: solo estaban declarados como dependencias raíz. Se añadieron también al manifiesto de `app/` y se regeneró `target/package.json` antes de ejecutar `electron-builder install-app-deps`.
3. La aplicación pasó a resolver los módulos, pero apareció un error de React Hooks. Se aisló la discrepancia entre el reconciliador ReactDOM compilado en producción y React cargado en desarrollo por el proceso Electron.
4. El bundle ahora incluye React Redux y el external de React selecciona explícitamente el build `production` o `development` según `NODE_ENV` de webpack. React, ReactDOM y React Redux se excluyen del snapshot V8 para evitar compartir estado interno con otro contexto.

La comprobación final con `pnpm start` cargó los plugins y completó la inicialización sin las excepciones previas. En el log aún pueden aparecer avisos de Wayland/VAAPI propios del entorno Linux; no impidieron montar el renderer.

## Rendimiento y recursos

La optimización crea un selector memoizado por instancia de `TermGroup`. El selector recibe el mapa Redux de grupos y la lista inmutable de hijos; si ambas entradas conservan su referencia, devuelve el array previo. Así evita asignar listas nuevas y propagar actualizaciones a panes cuando el estado cambiado no afecta a esos hijos. No cambia el modelo de sesiones ni el límite del scrollback.

La prueba añadida cubre dos comportamientos: conserva la identidad de la lista ante un cambio ajeno al árbol de grupos y recalcula cuando cambia un grupo hijo. Esta es evidencia del contrato de memoización; no mide FPS, latencia de render ni consumo durante una sesión real.

Los valores de configuración comparados entre base y HEAD permanecen iguales:

| Parámetro                       |                   Valor |
| ------------------------------- | ----------------------: |
| Scrollback por terminal         |            1.000 líneas |
| Tamaño de fuente                |                   12 px |
| Renderer WebGL                  | Desactivado por defecto |
| Soporte de imágenes en terminal |                Activado |
| Perfiles iniciales              |    1 perfil (`default`) |

Cada terminal mantiene una sesión PTY y una instancia de xterm; por ello, el uso total sigue dependiendo principalmente de la cantidad de terminales/panes abiertos, su scrollback y el contenido renderizado. No se midieron RSS, CPU ni consumo bajo carga, así que no se atribuye una reducción numérica de memoria o CPU a la memoización.

El build de producción reportó **572 KiB** para `bundle.js` en la etapa Webpack. Después del paso Babel/minificación posterior, el archivo final presente en `target/renderer/bundle.js` midió **2.007.648 bytes** (aprox. 1,91 MiB); no deben confundirse ambas etapas. No se compiló el commit base con el mismo entorno y pipeline para obtener una comparación equivalente. Una ejecución local registró **369 ms** de inicialización del renderer; es una sola muestra en Linux/Wayland, no un benchmark antes/después.

No se ejecutaron perfiles de memoria, CPU o GPU. Como referencias operativas reproducibles, los valores por defecto mantienen 1.000 líneas de scrollback por terminal, WebGL desactivado, imágenes habilitadas y un perfil inicial. Por tanto, el consumo agregado continúa dependiendo del número de sesiones/panes, el texto retenido y las extensiones activas; este rango no aporta cifras para estimar RAM por terminal.

## Validación observada

- `pnpm run build`: completó en el entorno Linux; Webpack emitió advertencias de dependencias del CLI y Node reportó una advertencia deprecada de `fs.Stats`.
- `pnpm test`: 21 pruebas pasaron y lint no tuvo errores; quedaron 43 advertencias.
- `pnpm run v8-snapshot`: generación y copia de snapshots para x64 y arm64 completadas.
- `pnpm start`: el renderer cargó plugins y terminó su inicialización sin las excepciones de carga/hooks observadas durante la migración.
- `pnpm install --lockfile-only --offline --frozen-lockfile` en raíz y `app/`: lockfiles coherentes con los manifiestos.
- La matriz CI de Windows, macOS y Linux no se ejecutó completa en este entorno; el arranque interactivo confirmado fue Linux/Wayland.

Las dos pruebas de `test/unit/selectors.test.ts` ya forman parte del HEAD actual. La validación de build y arranque se hizo en Linux; los runners Windows/macOS y el comportamiento del clipboard heredado en esas plataformas requieren confirmación en sus sistemas respectivos.

## Alcance funcional

Hyper sigue siendo una aplicación Electron para terminales locales, con sesiones PTY, múltiples pestañas y panes, perfiles, configuración visual, búsqueda, plugins, CLI, actualizaciones y empaquetado para escritorio. El rango no incorpora una nueva funcionalidad de usuario de gran alcance; prioriza compatibilidad del runtime y estabilidad de instalación, arranque y renderizado.

En términos de estructura, se mantienen las fronteras existentes: `app/` contiene proceso principal y servicios de escritorio; `lib/` contiene renderer, componentes y Redux; `cli/` contiene la interfaz de consola; `typings/` mantiene contratos TypeScript; `bin/` reúne soporte de instalación y snapshots. El trabajo tocó esas fronteras para actualizar contratos de Electron/Redux, no para cambiar la arquitectura de alto nivel.

## Cambios del último commit

El HEAD `65bea17` amplía el alcance documentado en `93371c58` con cinco archivos añadidos:

| Archivo                                    | Función                                                                                         |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `.nvmrc`                                   | Fija Node local en `24.24.0`.                                                                   |
| `.github/agents/hyper-maintainer.agent.md` | Define un agente de mantenimiento del proyecto y sus límites de edición y validación.           |
| `test/unit/selectors.test.ts`              | Añade 2 pruebas sobre identidad estable y recomputación del selector de grupos.                 |
| `typings/react-jsx.d.ts`                   | Aporta una declaración JSX de compatibilidad para tipos de dependencias antiguas bajo React 19. |
| Este informe                               | Registra alcance, decisiones y límites de medición del rango.                                   |

Esto deja la guía del entorno, la prueba de la optimización y su documentación versionadas junto a la migración, en vez de depender solo del estado local de desarrollo.

## Límites del informe

La comparación incluye solo commits alcanzables entre `890a332ed9c35ed87343647d3ec6611b8045b157` y `65bea17ee291ea4a3ca91ad2c051eb6af1cd5bc8`. Los cinco archivos descritos en “Cambios del último commit” están versionados y forman parte de las métricas. `target/`, el bundle y los snapshots son artefactos generados/ignorados: se usaron para validar, no se contabilizan como archivos modificados en el rango.

---

_Fuente de las métricas: historial y diff Git hasta `65bea17`; manifiestos y configuración; salida local de build, pruebas, snapshots y arranque. Los tamaños de bundle corresponden a etapas distintas del pipeline y las cifras de consumo son descriptivas, no sustituyen un benchmark reproducible._
