# Ajustes V17 — Alineación al stack tecnológico corporativo

Se ajustó todo el desarrollo (sobre la base de V16, incluidas las gráficas) para
cumplir con la mayoría del stack oficial, **sin perder funcionalidad ni diseño**.
Guía de configuración y pendientes en `NOTAS-STACK.md`.

## Aplicado
- **Angular** fijado a `^22.0.6`; **RxJS** a `~7.8.2`.
- **Tailwind v3 → v4.3.2**: `@import "tailwindcss"`, plugin `@tailwindcss/postcss`,
  `postcss` 8.5.16; se retiró `autoprefixer` y el `tailwind.config.js` (v4 CSS-first).
  Capa base de compatibilidad en `styles.css` para conservar el color de borde v3
  y el color del focus-ring del input de `ui.ts`.
- **Iconos → ng-icons** (`@ng-icons/core` + `@ng-icons/feather-icons` 34.0.0).
  `<app-icon>` conserva su API (name/size/strokeWidth/color), así que ninguna de las
  15 pantallas que lo usan cambió. Feather cubre ~36 iconos; los ~19 que Feather no
  trae (incl. el nuevo `layers-3`) se registran como SVG propios con la geometría
  original, sin pérdida visual. Se eliminó la dependencia `lucide`.
- **ECharts 6 + ngx-echarts 22**: `provideEchartsCore` cableado. Las gráficas
  actuales (Operaciones) se mantienen intactas; migrarlas a ECharts queda opcional.
- **Clarity 1.0.2**: init guardado en `main.ts` (solo falta el Project ID).
- **date-fns 4 / Luxon 3.7.2 / Marked 18 / Mermaid 11.16**: instaladas y documentadas.
- Scripts y `engines` preparados para **Bun** (Node ≥ 22.22.3).

## Pendiente en tu entorno con permisos (piezas privadas — ver NOTAS-STACK.md)
- **Flux** (`@sc-ingenieria/flux`): registro privado (`.npmrc.ejemplo` incluido).
- **MSAL / Azure AD**: tenant/clientId/redirectUri + activar `MSAL_PROVIDERS`.
- **SignalR**: URL del hub + token.
- **Clarity**: Project ID.

## Verificación
- Cobertura de iconos: 55/55 nombres usados quedan resueltos (0 faltantes).
- Type-check aislado de `icons.ts` + `icon.component.ts` + providers: sin errores.
- Nota: el `ng build` completo debe correrse en un entorno con **Node ≥ 22.22.3**.
