# GCO · Alineación al stack tecnológico corporativo

Este documento resume **qué se ajustó** para que el proyecto cumpla con el stack
oficial y **qué queda pendiente de habilitar en tu entorno con permisos** (las
piezas privadas de la compañía: Flux, MSAL/Azure AD, SignalR y el Project ID de
Clarity). Ningún cambio altera funcionalidad ni diseño existentes.

---

## 1. Qué quedó alineado (ya aplicado)

| Categoría | Antes | Ahora |
|-----------|-------|-------|
| Framework | Angular `^22.0.0` | Angular **`^22.0.6`** |
| Package manager | npm | **Bun** (scripts compatibles; ver §2) |
| Estilos | Tailwind **v3** (`@tailwind base/…`) | Tailwind **v4.3.2** (`@import "tailwindcss"` + `@tailwindcss/postcss`) |
| PostCSS | postcss ^8.4 + autoprefixer | **postcss 8.5.16** (autoprefixer ya no hace falta en v4) |
| Iconos | paquete `lucide` + SVG a mano | **ng-icons** (`@ng-icons/core` + `@ng-icons/feather-icons` 34.0.0) |
| Gráficos | — | **ECharts 6** + **ngx-echarts 22** (provider ya cableado) |
| Estado | Angular Signals | Angular Signals (sin cambios; ya cumplía) |
| RxJS | `~7.8.0` | `~7.8.2` |
| Analytics | — | **@microsoft/clarity 1.0.2** (init preparado, ver §6) |
| Fechas / Markdown / Diagramas | — | **date-fns 4**, **Luxon 3.7.2**, **Marked 18**, **Mermaid 11.16** disponibles (ver §7) |

### Iconos — detalle importante
El componente `<app-icon name="…">` **no cambió su API**, así que ninguna de las
~14 pantallas que lo usan tuvo que tocarse. Por dentro ahora usa **ng-icons**:

- Se usa el packset **Feather** (`@ng-icons/feather-icons`) para los ~35 iconos que
  Feather provee.
- Para los ~19 iconos que Feather **no** tiene (variantes de calendario, `gauge`,
  `sparkles`, `megaphone`, `heart-pulse`, `user-cog`, `bar-chart-3`, `loader-2`, …)
  se registraron **SVG personalizados con la geometría original** (extraída de
  Lucide 1.27), por lo que **no se pierde ningún icono ni cambia el diseño**.
- El mapa de nombres y el registro global viven en `src/app/ui/icons.ts`.

> Si tu estándar es Feather **estricto** (sin customs), puedes reemplazar los SVG
> personalizados por su equivalente Feather más cercano en `icons.ts`; el resto del
> código no requiere cambios.

### Tailwind v4 — nota de compatibilidad
En v4 el color de borde por defecto pasó a `currentColor`. El diseño original usa la
utilidad `border` sin color en ~47 lugares. Para preservarlo **sin tocar plantillas**
se añadió una capa base en `src/styles.css` que restaura el gris del token
`--gco-border`. El `tailwind.config.js` se eliminó (v4 es *CSS-first* y el `theme`
estaba vacío).

---

## 2. Cómo correr con Bun

```bash
bun install          # genera bun.lock y resuelve dependencias
bun run start        # ng serve --host 0.0.0.0  ->  http://localhost:4200
bun run build        # build de producción -> dist/gco
```

> **Node ≥ 22.22.3** es requisito de Angular 22 (definido en `engines`). Bun usa el
> Node/toolchain del sistema para el toolchain de Angular CLI, así que asegúrate de
> tener esa versión de Node instalada además de Bun.

---

## 3. Flux — Design System privado (`@sc-ingenieria/flux` 2.5.2-alpha-stable)

Flux vive en el **registro privado** de la compañía, así que **no** se añadió a
`package.json` (rompería `bun install` en un entorno sin acceso). Para habilitarlo
en tu entorno con permisos:

```bash
# 1) Autenticar el scope privado (plantilla incluida):
cp .npmrc.ejemplo .npmrc      # y edita URL + token del registro

# 2) Instalar Flux:
bun add @sc-ingenieria/flux@2.5.2-alpha-stable
```

Luego consúmelo según la documentación de Flux (import de sus `providers`/componentes
standalone o su módulo). La UI actual está construida con primitivos propios
(`app-card`, `app-btn`, `app-chip`, `app-modal`, `app-page-header`, inputs de
`ui.ts` / `fields.component.ts`). Puedes **migrarlos gradualmente** a sus equivalentes
de Flux sin tocar la lógica de negocio (store, dominio, formulario): basta con
reemplazar los primitivos en `src/app/ui/`.

---

## 4. MSAL / Azure AD (autenticación) — requiere tenant de la compañía

Los paquetes ya están en `package.json` (`@azure/msal-angular` 6 + `@azure/msal-browser`
5). Falta **el tenant/clientId/redirectUri** (datos privados), por eso el wiring se
deja aquí listo para pegar. Crea `src/app/core/auth/msal.config.ts`:

```ts
import {
  BrowserCacheLocation, InteractionType, IPublicClientApplication, PublicClientApplication,
} from '@azure/msal-browser'
import {
  MsalBroadcastService, MsalGuard, MsalGuardConfiguration, MsalInterceptor,
  MsalInterceptorConfiguration, MsalService, MSAL_GUARD_CONFIG, MSAL_INSTANCE,
  MSAL_INTERCEPTOR_CONFIG,
} from '@azure/msal-angular'
import { HTTP_INTERCEPTORS } from '@angular/common/http'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

const CLIENT_ID   = '<CLIENT_ID>'
const TENANT_ID   = '<TENANT_ID>'
const REDIRECT_URI = '<REDIRECT_URI>'   // p.ej. http://localhost:4200

export function MSALInstanceFactory(): IPublicClientApplication {
  return new PublicClientApplication({
    auth: {
      clientId: CLIENT_ID,
      authority: `https://login.microsoftonline.com/${TENANT_ID}`,
      redirectUri: REDIRECT_URI,
    },
    cache: { cacheLocation: BrowserCacheLocation.LocalStorage },
  })
}
export function MSALGuardConfigFactory(): MsalGuardConfiguration {
  return { interactionType: InteractionType.Redirect, authRequest: { scopes: ['user.read'] } }
}
export function MSALInterceptorConfigFactory(): MsalInterceptorConfiguration {
  const protectedResourceMap = new Map<string, Array<string>>()
  protectedResourceMap.set('https://graph.microsoft.com/v1.0/me', ['user.read'])
  // Agrega aquí tus APIs internas: protectedResourceMap.set('<API_URL>', ['<scope>'])
  return { interactionType: InteractionType.Redirect, protectedResourceMap }
}

export const MSAL_PROVIDERS = [
  provideHttpClient(withInterceptorsFromDi()),
  { provide: HTTP_INTERCEPTORS, useClass: MsalInterceptor, multi: true },
  { provide: MSAL_INSTANCE, useFactory: MSALInstanceFactory },
  { provide: MSAL_GUARD_CONFIG, useFactory: MSALGuardConfigFactory },
  { provide: MSAL_INTERCEPTOR_CONFIG, useFactory: MSALInterceptorConfigFactory },
  MsalService, MsalGuard, MsalBroadcastService,
]
```

Actívalo en `src/app/app.config.ts` (ya hay un marcador en el archivo):

```ts
import { MSAL_PROVIDERS } from './core/auth/msal.config'
// dentro de providers: [...]
  ...MSAL_PROVIDERS,
```

**Importante (MSAL v3+):** inicializa la instancia y procesa el redirect antes de
usarla. La forma sencilla en app standalone es en `AppComponent` (o un
`provideAppInitializer`):

```ts
// app.component.ts
constructor(private msal: MsalService) {}
ngOnInit() {
  this.msal.instance.initialize().then(() =>
    this.msal.instance.handleRedirectPromise())
}
```

Protege rutas con `MsalGuard` en `app.routes.ts`:

```ts
{ path: 'capacidad', component: CapacityScreenComponent, canActivate: [MsalGuard] },
```

---

## 5. SignalR (tiempo real) — requiere URL del hub de la compañía

Paquete ya incluido (`@microsoft/signalr` 10). Falta la **URL del hub** y el
**token** (privados). Crea `src/app/core/realtime/realtime.service.ts`:

```ts
import { Injectable, signal } from '@angular/core'
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr'

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private hub?: HubConnection
  readonly connected = signal(false)
  private readonly hubUrl = '<HUB_URL>' // p.ej. https://api.tu-servidor/hubs/notificaciones

  async connect(accessTokenFactory?: () => string | Promise<string>): Promise<void> {
    this.hub = new HubConnectionBuilder()
      .withUrl(this.hubUrl, accessTokenFactory ? { accessTokenFactory } : {})
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()
    this.hub.onreconnected(() => this.connected.set(true))
    this.hub.onclose(() => this.connected.set(false))
    await this.hub.start()
    this.connected.set(true)
  }
  on<T>(event: string, handler: (payload: T) => void): void { this.hub?.on(event, handler as (p: unknown) => void) }
  invoke<T>(method: string, ...args: unknown[]): Promise<T> { return this.hub!.invoke<T>(method, ...args) }
  async disconnect(): Promise<void> { await this.hub?.stop(); this.connected.set(false) }
}
```

Punto de integración natural: el store de notificaciones (`src/app/core/store.ts`)
y el drawer (`src/app/shell/notif-drawer.component.ts`). Al recibir un evento del hub,
llama a la acción del store que ya agrega notificaciones; la UI reacciona sola por
signals. Si usas MSAL, pásale el token: `connect(() => this.msal.acquireTokenSilent(...))`.

---

## 6. Microsoft Clarity (analytics) — solo falta el Project ID

Ya está cableado en `src/main.ts`. Solo pega el **Project ID** de la compañía:

```ts
const CLARITY_PROJECT_ID = 'xxxxxxxxxx' // <-- Project ID de Clarity
```

Con la cadena vacía queda **desactivado** y el proyecto corre igual.

---

## 7. Librerías disponibles del stack (date-fns, Luxon, Marked, Mermaid, ECharts)

Ya instaladas y listas para usar. No se forzó su uso para no alterar el diseño
actual; estos son los puntos de entrada recomendados:

**ECharts** (provider ya activo en `app.config.ts`). En el componente que lo use:
```ts
import { NgxEchartsDirective } from 'ngx-echarts'
// imports: [NgxEchartsDirective]
// template: <div echarts [options]="opts" class="h-64 w-full"></div>
```
Candidatos naturales: las gráficas de **Operaciones** (`operations.component.ts`) —
invitados vs. asistentes por mes (hoy `polyline`/SVG a mano), y las de capacidad
frente a meta anual, horas y participación por área promotora (V16) — pueden
migrarse a ECharts respetando los colores `--gco-*` y el top-5 con "ver todas".
Se dejaron **intactas** para no alterar el diseño; migrarlas es opcional.

**date-fns / Luxon** — para cálculos de fecha del calendario:
```ts
import { format, addMonths } from 'date-fns'
import { DateTime } from 'luxon'
DateTime.now().setZone('America/Bogota')
```

**Marked** — para renderizar descripciones/markdown:
```ts
import { marked } from 'marked'
const html = marked.parse(texto)   // sanitiza antes de inyectar
```

**Mermaid** — para diagramas (p. ej. el ciclo de vida del evento):
```ts
import mermaid from 'mermaid'
mermaid.initialize({ startOnLoad: false })
const { svg } = await mermaid.render('id', 'graph LR; A-->B;')
```

---

## 8. Opcionales de arquitectura (no aplicados para no arriesgar el diseño)

- **OnPush por defecto:** puede activarse componente por componente
  (`changeDetection: ChangeDetectionStrategy.OnPush`). El estado ya es por signals,
  así que es seguro, pero conviene verificar cada pantalla.
- **Zoneless:** se mantuvo `provideZoneChangeDetection` por estabilidad. Migrar a
  `provideZonelessChangeDetection()` es posible pero requiere revisar temporizadores
  y flujos RxJS que hoy dependen de Zone.
