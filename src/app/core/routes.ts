/* GCO · navegación por rol simplificada (Angular port)
 * Los iconos se representan como nombres kebab-case y los resuelve <app-icon>
 * (ng-icons: packset Feather + SVG propios). Ver src/app/ui/icons.ts. */
import { ROLE_BIT, type Role } from './domain'
export interface RouteDef { key: string; label: string; icon: string; href: string; roles: number }
export interface NavGroup { group: string; items: RouteDef[] }
const R = ROLE_BIT
export const NAV: NavGroup[] = [
  { group: 'Principal', items: [
    { key: 'miCapacidad', label: 'Mi capacidad', icon: 'gauge', href: '/capacidad', roles: R.colaborador | R.lider | R.area_promotora },
    { key: 'agenda', label: 'Agenda de eventos', icon: 'compass', href: '/agenda-de-eventos', roles: R.colaborador },
    { key: 'calendario', label: 'Calendario', icon: 'calendar-days', href: '/calendario', roles: R.colaborador | R.lider | R.area_promotora | R.for_plus },
  ] },
  { group: 'Gestión', items: [
    { key: 'gestion', label: 'Gestión de eventos', icon: 'inbox', href: '/gestion-de-eventos', roles: R.for_plus },
    { key: 'comunicaciones', label: 'Comunicaciones', icon: 'megaphone', href: '/notificaciones', roles: R.for_plus },
    { key: 'misEventos', label: 'Mis eventos', icon: 'clipboard-list', href: '/mis-eventos', roles: R.area_promotora },
    { key: 'equipo', label: 'Mi equipo', icon: 'users', href: '/mi-equipo', roles: R.lider },
    { key: 'aprobaciones', label: 'Aprobaciones', icon: 'clipboard-check', href: '/aprobaciones', roles: R.colaborador | R.lider },
  ] },
  { group: 'Capacidad y análisis', items: [
    { key: 'capacidad', label: 'Capacidad', icon: 'gauge', href: '/capacidad', roles: R.for_plus },
    { key: 'analitica', label: 'Analítica', icon: 'bar-chart-3', href: '/analitica', roles: R.for_plus },
  ] },
  { group: 'Accesos', items: [
    { key: 'solicitar', label: 'Solicitar acceso', icon: 'shield-plus', href: '/solicitar-acceso', roles: R.colaborador | R.lider },
    { key: 'accesos', label: 'Accesos y roles', icon: 'user-cog', href: '/solicitudes-de-acceso', roles: R.for_plus },
  ] },
]
export const CREATE_EVENT: RouteDef = { key: 'crear', label: 'Crear evento', icon: 'calendar-plus', href: '/crear-evento', roles: R.area_promotora | R.for_plus }
export const REAL_SCREENS = ['miCapacidad', 'agenda', 'calendario', 'gestion', 'misEventos', 'equipo', 'aprobaciones', 'solicitar', 'accesos', 'crear', 'capacidad', 'analitica', 'comunicaciones']
const HIDDEN: RouteDef[] = [{ key: 'inicio', label: 'Inicio', icon: 'gauge', href: '/', roles: 0 }]
const FLAT = [...NAV.flatMap((g) => g.items), ...HIDDEN, CREATE_EVENT]
const PREFIX_ALIAS: [string, string][] = [['/editar-evento', '/crear-evento'], ['/evento', '/gestion-de-eventos']]
export const navForRole = (role: Role) => { const bit = ROLE_BIT[role]; return NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles & bit) })).filter((g) => g.items.length) }
export const canCreateEvent = (role: Role) => !!(CREATE_EVENT.roles & ROLE_BIT[role])
export const routeByKey = (key: string) => FLAT.find((i) => i.key === key)
export const routeByHref = (href: string) => FLAT.find((i) => i.href === href) || (() => { const a = PREFIX_ALIAS.find(([p]) => href.startsWith(p)); return a ? FLAT.find((i) => i.href === a[1]) : undefined })()
export const labelOf = (key: string) => routeByKey(key)?.label || 'Módulo'
export const iconOf = (key: string) => routeByKey(key)?.icon || 'gauge'
export const isReal = (key: string) => REAL_SCREENS.includes(key)
export const REDIRECTS: Record<string, { to: string; byRole?: Partial<Record<Role, string>> }> = {
  '/eventos-disponibles': { to: '/agenda-de-eventos' }, '/mis-inscripciones': { to: '/agenda-de-eventos' }, '/eventos-por-revisar': { to: '/gestion-de-eventos' }, '/inscritos-y-cupos': { to: '/mis-eventos', byRole: { for_plus: '/gestion-de-eventos', area_promotora: '/mis-eventos' } }, '/citaciones': { to: '/mis-eventos' }, '/asistencia-y-cierre': { to: '/mis-eventos' }, '/periodos': { to: '/solicitudes-de-acceso' }, '/areas': { to: '/solicitudes-de-acceso' }, '/personas': { to: '/mi-equipo' },
}
export const redirectFor = (path: string, role: Role) => REDIRECTS[path]?.byRole?.[role] ?? REDIRECTS[path]?.to
