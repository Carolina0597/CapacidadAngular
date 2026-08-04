/**
 * Registro de iconos GCO para ng-icons (@ng-icons/core).
 *
 * Fuente primaria: Feather Icons (@ng-icons/feather-icons) — el packset del stack.
 * Para los ~19 iconos que Feather no incluye (variantes de calendario, gauge,
 * sparkles, megaphone, etc.) se registran SVG personalizados con la geometria
 * EXACTA que el proyecto usaba antes (extraida de Lucide 1.27), de modo que no
 * se pierde ningun icono ni cambia el diseno.
 *
 * El componente <app-icon> (icon.component.ts) traduce los nombres kebab-case
 * usados en las plantillas (p. ej. name="calendar-days") a la clave registrada.
 */
import { provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import {
  featherAlertCircle, featherAlertTriangle, featherArrowLeft, featherArrowUpRight,
  featherCheck, featherCheckCircle, featherChevronDown, featherChevronLeft,
  featherChevronRight, featherClock, featherCompass, featherDownload,
  featherEye, featherFileText, featherFilter, featherHelpCircle,
  featherInbox, featherInfo, featherMail, featherMapPin,
  featherMenu, featherMonitor, featherPlus, featherPlusCircle,
  featherRotateCcw, featherSearch, featherStar, featherTarget,
  featherTrash2, featherTrendingUp, featherUpload, featherUserCheck,
  featherUserPlus, featherUsers, featherX,
} from '@ng-icons/feather-icons'

/* -------- Iconos personalizados (gaps de Feather, geometria original Lucide) -------- */
const gcoBuilding2 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/></svg>'
const gcoCalendarCheck = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>'
const gcoCalendarDays = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>'
const gcoCalendarPlus = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 19h6"/><path d="M16 2v4"/><path d="M19 16v6"/><path d="M21 12.598V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.5"/><path d="M3 10h18"/><path d="M8 2v4"/></svg>'
const gcoCalendarX2 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"/><path d="M3 10h18"/><path d="m17 22 5-5"/><path d="m17 17 5 5"/></svg>'
const gcoCheckCheck = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>'
const gcoCircleCheckBig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/></svg>'
const gcoClipboardCheck = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>'
const gcoClipboardList = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>'
const gcoGauge = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>'
const gcoHeartPulse = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></svg>'
const gcoHourglass = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>'
const gcoMegaphone = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/></svg>'
const gcoPencilLine = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21h8"/><path d="m15 5 4 4"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/></svg>'
const gcoShieldPlus = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>'
const gcoSparkles = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>'
const gcoUserCog = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15H6a4 4 0 0 0-4 4v2"/><path d="m14.305 16.53.923-.382"/><path d="m15.228 13.852-.923-.383"/><path d="m16.852 12.228-.383-.923"/><path d="m16.852 17.772-.383.924"/><path d="m19.148 12.228.383-.923"/><path d="m19.53 18.696-.382-.924"/><path d="m20.772 13.852.924-.383"/><path d="m20.772 16.148.924.383"/><circle cx="18" cy="15" r="3"/><circle cx="9" cy="7" r="4"/></svg>'
const gcoBarChart3 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>'
const gcoLoader2 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
const gcoLayers3 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/></svg>'

/** Mapa nombre-en-plantilla (kebab) -> clave registrada en ng-icons. */
export const GCO_ICON_ALIASES: Record<string, string> = {
  'alert-circle': 'featherAlertCircle',
  'alert-triangle': 'featherAlertTriangle',
  'arrow-left': 'featherArrowLeft',
  'arrow-up-right': 'featherArrowUpRight',
  'bar-chart-3': 'gcoBarChart3',
  'building-2': 'gcoBuilding2',
  'calendar-check': 'gcoCalendarCheck',
  'calendar-days': 'gcoCalendarDays',
  'calendar-plus': 'gcoCalendarPlus',
  'calendar-x-2': 'gcoCalendarX2',
  'check': 'featherCheck',
  'check-check': 'gcoCheckCheck',
  'check-circle-2': 'featherCheckCircle',
  'chevron-down': 'featherChevronDown',
  'chevron-left': 'featherChevronLeft',
  'chevron-right': 'featherChevronRight',
  'circle-check-big': 'gcoCircleCheckBig',
  'clipboard-check': 'gcoClipboardCheck',
  'clipboard-list': 'gcoClipboardList',
  'clock': 'featherClock',
  'clock-3': 'featherClock',
  'compass': 'featherCompass',
  'download': 'featherDownload',
  'eye': 'featherEye',
  'file-text': 'featherFileText',
  'filter': 'featherFilter',
  'gauge': 'gcoGauge',
  'heart-pulse': 'gcoHeartPulse',
  'help-circle': 'featherHelpCircle',
  'hourglass': 'gcoHourglass',
  'inbox': 'featherInbox',
  'info': 'featherInfo',
  'loader-2': 'gcoLoader2',
  'layers-3': 'gcoLayers3',
  'mail': 'featherMail',
  'map-pin': 'featherMapPin',
  'megaphone': 'gcoMegaphone',
  'menu': 'featherMenu',
  'monitor': 'featherMonitor',
  'pencil-line': 'gcoPencilLine',
  'plus': 'featherPlus',
  'plus-circle': 'featherPlusCircle',
  'rotate-ccw': 'featherRotateCcw',
  'search': 'featherSearch',
  'shield-plus': 'gcoShieldPlus',
  'sparkles': 'gcoSparkles',
  'star': 'featherStar',
  'target': 'featherTarget',
  'trash-2': 'featherTrash2',
  'trending-up': 'featherTrendingUp',
  'upload': 'featherUpload',
  'user-check': 'featherUserCheck',
  'user-cog': 'gcoUserCog',
  'user-plus': 'featherUserPlus',
  'users': 'featherUsers',
  'x': 'featherX',
}

/** Providers de iconos para bootstrap (app.config.ts). */
export const GCO_ICONS_PROVIDERS = [
  provideNgIconsConfig({ size: '1em' }),
  provideIcons({
    featherAlertCircle,
    featherAlertTriangle,
    featherArrowLeft,
    featherArrowUpRight,
    featherCheck,
    featherCheckCircle,
    featherChevronDown,
    featherChevronLeft,
    featherChevronRight,
    featherClock,
    featherCompass,
    featherDownload,
    featherEye,
    featherFileText,
    featherFilter,
    featherHelpCircle,
    featherInbox,
    featherInfo,
    featherMail,
    featherMapPin,
    featherMenu,
    featherMonitor,
    featherPlus,
    featherPlusCircle,
    featherRotateCcw,
    featherSearch,
    featherStar,
    featherTarget,
    featherTrash2,
    featherTrendingUp,
    featherUpload,
    featherUserCheck,
    featherUserPlus,
    featherUsers,
    featherX,
    gcoBuilding2,
    gcoCalendarCheck,
    gcoCalendarDays,
    gcoCalendarPlus,
    gcoCalendarX2,
    gcoCheckCheck,
    gcoCircleCheckBig,
    gcoClipboardCheck,
    gcoClipboardList,
    gcoGauge,
    gcoHeartPulse,
    gcoHourglass,
    gcoMegaphone,
    gcoPencilLine,
    gcoShieldPlus,
    gcoSparkles,
    gcoUserCog,
    gcoBarChart3,
    gcoLoader2,
    gcoLayers3,
  }),
]
