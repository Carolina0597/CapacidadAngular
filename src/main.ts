import { bootstrapApplication } from '@angular/platform-browser'
import { AppComponent } from './app/app.component'
import { appConfig } from './app/app.config'

// Microsoft Clarity (analytics) — pega aquí el Project ID de la compañía.
// Con cadena vacía queda DESACTIVADO y la app corre igual. Ver NOTAS-STACK.md (§6).
const CLARITY_PROJECT_ID = ''
if (CLARITY_PROJECT_ID && typeof window !== 'undefined') {
  import('@microsoft/clarity')
    .then((m) => m.default.init(CLARITY_PROJECT_ID))
    .catch((err) => console.error('Clarity init falló:', err))
}

bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err))
