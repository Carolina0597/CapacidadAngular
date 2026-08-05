# GCO · Capacidad Organizacional — Angular

Migración del prototipo Next.js/React a **Angular 22** (standalone components + signals).

## Requisitos

- **Node.js ≥ 22.22.3** (o 24.15+/26+). Angular 22 lo exige.
- **npm** para instalar dependencias.

> **Actualización (V17):** el package manager oficial ahora es **Bun**
> (`bun install` / `bun run start` / `bun run build`) y el stack quedó alineado
> (Tailwind v4, ng-icons, ECharts, MSAL, SignalR, Clarity…). Ver `NOTAS-STACK.md`.

## Puesta en marcha

```bash
npm install
npm start        # ng serve --host 0.0.0.0  (http://localhost:4200)
npm run build    # build de producción -> dist/gco
```

## Notas de la migración

- **TypeScript 6.0**: Angular 22 requiere `typescript >=6.0 <6.1` (fijado en `~6.0.3`).
- **Iconos**: `lucide-react` se reemplazó por un `IconComponent` propio (`src/app/ui/icon.component.ts`)
  que renderiza SVG inline desde el paquete `lucide`. Los nombres se pasan en kebab-case
  (`name="calendar-days"`), con un pequeño mapa de alias para nombres que cambiaron de versión.
- **Estado**: el store de Zustand se portó a un servicio con Angular signals (`src/app/core/store.ts`),
  conservando acciones, selectores y persistencia en `localStorage`.
- **Formulario de evento**: el asistente de 5 pasos vive en `src/app/event-form/`
  (orquestador + primitivos de campo + pasos + resumen + revisión).
- **Fuentes**: el _inlining_ de Google Fonts está desactivado en `angular.json`
  (`optimization.fonts.inline = false`) para permitir builds sin acceso de red;
  la fuente se carga en tiempo de ejecución vía el `<link>` de `index.html`.

## Estructura

```
src/app/
  core/        dominio, store (signals), rutas, modelo del formulario
  ui/          primitivos (Card, Chip, Btn, PageHeader, Modal…), IconComponent, EventLifecycle
  shell/       layout principal + drawer de notificaciones
  screens/     pantallas (bandeja, calendario, mi-equipo, operaciones For+, detalle de evento…)
  event-form/  asistente Crear/Editar evento
```
