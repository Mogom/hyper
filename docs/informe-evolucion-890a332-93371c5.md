# Hyper | Informe de evolución

**Rango:** `890a332` → `93371c5`  
**Periodo:** 4 nov 2026 – 10 dic 2026  
**Commit final:** `93371c58443bcb0acf1f38c66a9efa7eb7deaa7c` · `optimization`

> Hyper mantiene su alcance como terminal de escritorio extensible. El trabajo del rango se concentra en modernizar Electron y React/Redux, estabilizar instalación y arranque, y reducir renders innecesarios en los grupos de terminal.

## Resumen

| Indicador                      |                                                   Resultado |
| ------------------------------ | ----------------------------------------------------------: |
| Commits en el rango            |                                                           7 |
| Archivos modificados           |                                                          34 |
| Código fuente                  |                    27 archivos; +156 / -90 líneas; neto +66 |
| Lockfiles                      |                        +1.214 / -1.362 líneas de resolución |
| Plataformas configuradas en CI |                    Windows, macOS, Linux y builds ARM Linux |
| Perfil de recursos medido      | No hay benchmark comparable de CPU/RAM entre ambos extremos |

El cambio de líneas total es `+1.421 / -1.484`. Gran parte de esa actividad corresponde a lockfiles y re-resolución de dependencias, no a una reescritura equivalente de código de producto.

## Cronología

| Commit     | Cambio principal                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `bc537076` | Hace opcional la instalación de DevTools en desarrollo y evita que un fallo al descargarlas interrumpa el inicio.       |
| `90cf6a21` | Actualiza Electron y sus herramientas; adapta tipos de ventanas, updater, menús y compatibilidad de `@electron/remote`. |
| `9c8f6bb5` | Alinea ESLint con `typescript-eslint` 8, incorpora el comando `pnpm start` y actualiza las supresiones de reglas.       |
| `17546784` | Ajusta reglas de ESLint para la nueva versión del plugin de TypeScript.                                                 |
| `4ed6a890` | Corrige incompatibilidades de lint en menús y updater.                                                                  |
| `d48c5923` | Agrega la instalación de Electron al flujo `postinstall`.                                                               |
| `93371c58` | Fija Node 24, actualiza React/Redux, corrige el empaquetado del renderer y memoiza la selección de grupos de terminal.  |

## Versiones

| Componente                        |     Base `890a332` |      HEAD `93371c5` |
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

## Cambios de producto y plataforma

- **Arranque y distribución:** el flujo de instalación ahora obtiene Electron, genera snapshots y reconstruye dependencias nativas; se corrigió además el acceso a módulos relativos usado por `@electron/remote`.
- **Electron 45:** los comandos y menús usan `BaseWindow` donde la API ya no garantiza un `BrowserWindow`; se ajustaron eventos de actualización y el menú del Dock.
- **Plugins:** las respuestas IPC de `child_process.exec` y `execFile` normalizan `stdout` y `stderr` a texto.
- **DevTools:** su instalación durante desarrollo requiere `HYPER_INSTALL_DEVTOOLS=1`; los errores de descarga quedan registrados sin bloquear la ventana. La integración Redux usa la extensión global si está disponible y recurre a `compose` normal si no.
- **Snapshots V8:** React, ReactDOM y React Redux se excluyen del snapshot para evitar compartir estado interno entre contextos del renderer.
- **Compatibilidad de clipboard:** se conservó el acceso síncrono heredado para rutas macOS/Windows. El propio código marca esas rutas como no verificadas en esas plataformas.

## Rendimiento y recursos

La optimización del commit final crea un selector memoizado por `TermGroup`. Si el mapa de grupos y la lista de hijos no cambian, devuelve la misma referencia en vez de construir un array nuevo tras cada actualización de Redux. Esto reduce trabajo y propagación de renders en la composición de panes; no cambia el modelo de sesiones ni el límite del scrollback.

Los valores de configuración comparados entre base y HEAD permanecen iguales:

| Parámetro                       |                   Valor |
| ------------------------------- | ----------------------: |
| Scrollback por terminal         |            1.000 líneas |
| Tamaño de fuente                |                   12 px |
| Renderer WebGL                  | Desactivado por defecto |
| Soporte de imágenes en terminal |                Activado |
| Perfiles iniciales              |    1 perfil (`default`) |

Cada terminal mantiene una sesión PTY y una instancia de xterm; por ello, el uso total sigue dependiendo principalmente de la cantidad de terminales/panes abiertos, su scrollback y el contenido renderizado. No se midieron RSS, CPU ni consumo bajo carga, así que no se atribuye una reducción numérica de memoria o CPU a la memoización.

El build de producción de este entorno reportó un bundle renderer de **572 KiB** en la salida de Webpack. No se generó en esta revisión una medición comparable del commit base. Una ejecución local registró **369 ms** de inicialización del renderer; es una única muestra en Linux/Wayland, no un benchmark antes/después.

## Validación observada

- `pnpm run build`: completó; Webpack emitió advertencias de dependencias del CLI y Node reportó una advertencia deprecada de `fs.Stats`.
- `pnpm test`: 21 pruebas pasaron y lint no tuvo errores; quedaron 43 advertencias.
- `pnpm run v8-snapshot`: generación y copia de snapshots para x64 y arm64 completadas.
- `pnpm start`: el renderer cargó plugins y terminó su inicialización sin las excepciones de carga/hooks observadas durante la migración.
- La validación interactiva de CI para Windows, macOS y Linux no se ejecutó completa en esta revisión.

El resultado de `pnpm test` corresponde al worktree local al generar este documento. Incluye dos pruebas del archivo local no versionado `test/unit/selectors.test.ts`; no forman parte del rango de commits descrito.

## Alcance funcional

Hyper sigue siendo una aplicación Electron para terminales locales, con sesiones PTY, múltiples pestañas y panes, perfiles, configuración visual, búsqueda, plugins, CLI, actualizaciones y empaquetado para escritorio. El rango no incorpora una nueva funcionalidad de usuario de gran alcance; prioriza compatibilidad del runtime y estabilidad de instalación, arranque y renderizado.

## Límites del informe

La comparación incluye solo commits alcanzables entre `890a332ed9c35ed87343647d3ec6611b8045b157` y `93371c58443bcb0acf1f38c66a9efa7eb7deaa7c`. Al tomar el inventario había cuatro elementos locales sin seguimiento que no pertenecían a ese rango: `.github/agents/`, `.nvmrc`, `test/unit/selectors.test.ts` y `typings/react-jsx.d.ts`. No se contabilizan como cambios comprometidos.

---

_Fuente de las métricas: historial y diff Git del rango; valores de configuración; salida local de build, pruebas y snapshots. Las cifras de consumo son descriptivas y no sustituyen un benchmark reproducible._
