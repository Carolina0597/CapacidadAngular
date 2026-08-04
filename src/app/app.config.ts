import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core'
import { provideRouter, withInMemoryScrolling } from '@angular/router'
import { provideEchartsCore } from 'ngx-echarts'
import { routes } from './app.routes'
import { GCO_ICONS_PROVIDERS } from './ui/icons'

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),

    // Iconos (ng-icons: packset Feather + SVG propios). Ver src/app/ui/icons.ts
    ...GCO_ICONS_PROVIDERS,

    // ECharts (carga diferida del core). Uso: <div echarts [options]="..."></div>
    provideEchartsCore({ echarts: () => import('echarts') }),

    // ── Azure AD / MSAL (privado de la compañía) ────────────────────────────
    // Requiere tenant/clientId/redirectUri. El wiring listo para pegar está en
    // NOTAS-STACK.md (§4). Una vez creado src/app/core/auth/msal.config.ts:
    //   import { MSAL_PROVIDERS } from './core/auth/msal.config'
    //   ...MSAL_PROVIDERS,
  ],
}
