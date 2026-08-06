import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router } from '@angular/router'
import { GcoStore, sel } from '../core/store'
import { ACT, Role, USERS, getEventLifecycle } from '../core/domain'
import type { ActivityType, GcoEvent } from '../core/domain'
import {
  CardComponent, ChipComponent, BtnComponent, PageHeaderComponent, cx,
} from '../ui/ui'
import { IconComponent } from '../ui/icon.component'
import { EventLifecycleComponent } from '../ui/event-lifecycle.component'

type CalendarView = 'semana' | 'mes' | 'lista'
type Theme = { bg: string; border: string; fg: string }

type CalendarItem = {
  id: string
  title: string
  type: ActivityType | ''
  area: string
  status: GcoEvent['estado']
  date: string
  start: string
  end: string
  modality: string
  location: string
  people: number
  approved: boolean
}

const DEFAULT_TYPE_THEME: Theme = { bg: '#edf1f5', border: '#c9d2dd', fg: '#526278' }

const TYPE_THEME: Record<string, Theme> = {
  normativa: { bg: '#eaf2ff', border: '#9fc2f4', fg: '#1761ad' },
  formacion_normativa: { bg: '#eaf2ff', border: '#9fc2f4', fg: '#1761ad' },
  voluntaria: { bg: '#fff4d8', border: '#efc768', fg: '#976000' },
  formacion_voluntaria: { bg: '#fff4d8', border: '#efc768', fg: '#976000' },
  corporativa: { bg: '#e8f6e5', border: '#a7d99d', fg: '#277c27' },
  formacion_corporativa: { bg: '#e8f6e5', border: '#a7d99d', fg: '#277c27' },
  experiencia: { bg: '#f1e9fb', border: '#c8a9eb', fg: '#7241a6' },
  sensibilizacion: { bg: '#e6f7f7', border: '#91d5d8', fg: '#13787d' },
  asesoria: { bg: '#fde9ec', border: '#f3a9b4', fg: '#b33a4d' },
  asesorias: { bg: '#fde9ec', border: '#f3a9b4', fg: '#b33a4d' },
  otras: DEFAULT_TYPE_THEME,
  otra: DEFAULT_TYPE_THEME,
  default: DEFAULT_TYPE_THEME,
}

function normalizeType(value?: string) {
  return (
    (value || 'default')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'default'
  )
}

function getTypeTheme(value?: string): Theme {
  return TYPE_THEME[normalizeType(value)] ?? DEFAULT_TYPE_THEME
}

const MANAGEMENT_STATE_THEME: Record<string, Theme> = {
  borrador: { bg: '#f1f5f9', border: '#cbd5e1', fg: '#475569' },
  en_revision: { bg: '#eaf2ff', border: '#93b7f5', fg: '#1d4ed8' },
  devuelto: { bg: '#fff7d6', border: '#f2c94c', fg: '#9a6700' },
  rechazado: { bg: '#fde8ec', border: '#f1a5b2', fg: '#b4233f' },
  priorizado_otro_periodo: { bg: '#f3e8ff', border: '#c4a3e8', fg: '#7e22ce' },
  reprogramado: { bg: '#f3e8ff', border: '#c4a3e8', fg: '#7e22ce' },
  aprobado: { bg: '#e8f7ec', border: '#9fd2aa', fg: '#247a35' },
  publicado: { bg: '#e8f7ec', border: '#9fd2aa', fg: '#247a35' },
  inscripciones_abiertas: { bg: '#e5f8f0', border: '#83d4b4', fg: '#087f5b' },
  inscripciones_cerradas: { bg: '#fff3dc', border: '#edbd67', fg: '#9a5b00' },
  gestion_participantes: { bg: '#fff3dc', border: '#edbd67', fg: '#9a5b00' },
  en_aprobacion: { bg: '#fff3dc', border: '#edbd67', fg: '#9a5b00' },
  cupos_asignados: { bg: '#edf6ff', border: '#9fc8ef', fg: '#1761ad' },
  citado: { bg: '#edf6ff', border: '#9fc8ef', fg: '#1761ad' },
  en_ejecucion: { bg: '#e8f7ec', border: '#91cf9f', fg: '#247a35' },
  pendiente_cierre: { bg: '#fff0e5', border: '#f2b27f', fg: '#c35b13' },
  cerrado: { bg: '#e9f7ef', border: '#8fd1a6', fg: '#1f7a3f' },
  cancelado: { bg: '#f3f4f6', border: '#cbd5e1', fg: '#64748b' },
}
const PERSONAL_THEME: Record<string, Theme> = {
  obligatorio: { bg: '#fff1e6', border: '#f2a65a', fg: '#b45309' },
  inscrito: { bg: '#e8f7ec', border: '#86c995', fg: '#247a35' },
  invitado: { bg: '#f2eaff', border: '#bea0e5', fg: '#7e3fb2' },
  disponible: { bg: '#eef3f7', border: '#cbd5df', fg: '#536274' },
  pendiente: { bg: '#fff7d6', border: '#f2c94c', fg: '#9a6700' },
  confirmar: { bg: '#fff0e5', border: '#f2b27f', fg: '#c35b13' },
  confirmada: { bg: '#e8f7ec', border: '#86c995', fg: '#247a35' },
  rechazado: { bg: '#fde8ec', border: '#f1a5b2', fg: '#b4233f' },
  neutro: { bg: '#f6f7f9', border: '#d9dee5', fg: '#7b8794' },
}

function getActivityLabel(value?: string) {
  if (!value) return 'Evento'
  const direct = (ACT as any)[value]
  if (direct) return direct[0]
  const normalized = normalizeType(value)
  const match = Object.entries(ACT).find(([key]) => normalizeType(key) === normalized)
  return (match?.[1] as any)?.[0] ?? value
}

function hasUserScheduleConflict(event: GcoEvent, userId: string, events: GcoEvent[], enrollments: any[]) {
  const sessions = event.sesiones || []
  return enrollments
    .filter((en) => en.userId === userId && en.eventId !== event.id && en.estadoInscripcion !== 'cancelado')
    .some((en) => {
      const other = events.find((e) => e.id === en.eventId)
      return (other?.sesiones || []).some((a: any) => sessions.some((b: any) => a.fecha === b.fecha && a.ini < b.fin && a.fin > b.ini))
    })
}

const DEMO_SCHEDULE = [
  ['08:00', '10:00', 'Virtual'],
  ['10:30', '12:00', 'Auditorio principal'],
  ['14:00', '16:00', 'Sala creativa'],
  ['08:30', '10:30', 'Virtual'],
  ['14:30', '16:30', 'Auditorio principal'],
] as const

function monthFromPeriod(period: string) {
  const months: Record<string, number> = {
    Enero: 0, Febrero: 1, Marzo: 2, Abril: 3, Mayo: 4, Junio: 5,
    Julio: 6, Agosto: 7, Septiembre: 8, Octubre: 9, Noviembre: 10, Diciembre: 11,
  }
  const [name, yearText] = period.split(' ')
  return new Date(Number(yearText) || 2026, months[name] ?? 7, 1)
}
function iso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function startOfWeek(date: Date) {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() - day + 1)
  d.setHours(0, 0, 0, 0)
  return d
}
function addDays(date: Date, n: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}
function itemFromEvent(event: GcoEvent, index: number, visibleMonth: Date): CalendarItem {
  const session = event.sesiones?.[0] as any
  const fallbackDay = 4 + ((index * 3) % 22)
  const date = session?.fecha || (event as any).fecha || iso(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), fallbackDay))
  const demo = DEMO_SCHEDULE[index % DEMO_SCHEDULE.length]
  const model = (event.model || {}) as Record<string, any>
  return {
    id: event.id,
    title: event.nombre,
    type: event.tipo as any,
    area: event.area,
    status: event.estado,
    date,
    start: session?.horaInicio || model['horaInicio'] || demo[0],
    end: session?.horaFin || model['horaFin'] || demo[1],
    modality: session?.modalidad || model['modalidad'] || (index % 2 ? 'Presencial' : 'Virtual'),
    location: session?.lugar || model['lugar'] || demo[2],
    people: (event as any).publicoObjetivo || event.cupos || 0,
    approved: ['aprobado', 'aprobado_condicionado', 'publicado', 'pendiente_cierre', 'cerrado'].includes(event.estado),
  }
}

@Component({
  selector: 'app-calendario',
  standalone: true,
  imports: [CommonModule, CardComponent, ChipComponent, BtnComponent, PageHeaderComponent, IconComponent, EventLifecycleComponent],
  template: `
    <main class="px-4 md:px-7 py-6 max-w-[1600px] w-full mx-auto">
      <app-page-header
        [title]="isManagement() ? 'Cronograma de eventos' : 'Agenda de eventos'"
        [sub]="isManagement() ? 'Visión semanal y mensual de todos los eventos y sus estados' : 'Consulta los eventos disponibles, las inscripciones activas y tus eventos obligatorios'">
        <div right class="flex flex-wrap items-center gap-2">
          <button (click)="move(-1)" class="fx grid place-items-center rounded-[10px] bg-white border" [style.width.px]="40" [style.height.px]="40" style="border-color:var(--gco-border-strong)" aria-label="Periodo anterior"><app-icon name="chevron-left" [size]="18" /></button>
          <div class="min-w-[170px] rounded-[11px] bg-white border px-4 py-2" style="border-color:var(--gco-border-strong)">
            <p class="text-[10px] font-semibold" style="color:var(--gco-text-3)">Periodo visible</p>
            <p class="text-sm font-bold capitalize">{{ monthLabel() }}</p>
          </div>
          <button (click)="move(1)" class="fx grid place-items-center rounded-[10px] bg-white border" [style.width.px]="40" [style.height.px]="40" style="border-color:var(--gco-border-strong)" aria-label="Periodo siguiente"><app-icon name="chevron-right" [size]="18" /></button>
          <button (click)="anchor.set(mfp(period()))" class="fx inline-flex items-center gap-2 rounded-[10px] bg-white border px-4 py-2.5 text-sm font-semibold" style="border-color:var(--gco-border-strong)"><app-icon name="calendar-days" [size]="16" /> Hoy</button>
          <button (click)="filtersOpen.set(!filtersOpen())" class="fx inline-flex items-center gap-2 rounded-[10px] bg-white border px-4 py-2.5 text-sm font-semibold" [style.border-color]="filtersOpen() ? 'var(--gco-green)' : 'var(--gco-border-strong)'" [style.color]="filtersOpen() ? 'var(--gco-green-dark)' : 'var(--gco-text)'"><app-icon name="filter" [size]="16" /> Filtros</button>
        </div>
      </app-page-header>

      <app-card class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 overflow-hidden mb-5" style="display:grid">
        <ng-container *ngIf="isManagement(); else personalKpis">
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'calendar-days', label:'Eventos visibles', value:strn(filtered().length), note:'Periodo '+period(), tone:'#7254d8' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'clock-3', label:'Horas programadas', value:hoursLabel(), note:'Según sesiones registradas', tone:'#2478d2' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'users', label:'Personas impactadas', value:peopleImpacted(), note:'Público objetivo', tone:'#4aa633' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'star', label:'Áreas promoviendo', value:strn(areasCount()), note:'Áreas activas', tone:'#e6a31a' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'check-circle-2', label:'Eventos aprobados', value:strn(approvedCount()), note:filtered().length ? pctApproved()+'% del total' : 'Sin registros', tone:'#dc5465' }" />
        </ng-container>
        <ng-template #personalKpis>
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'calendar-days', label:'Eventos del periodo', value:strn(filtered().length), note:'Periodo '+period(), tone:'#7254d8' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'clock-3', label:'Horas programadas', value:hoursLabel(), note:'Agenda visible', tone:'#2478d2' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'user-check', label:'Inscripciones activas', value:strn(openEnrollCount()), note:'Puedes inscribirte', tone:'#4aa633' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'star', label:'Eventos obligatorios', value:strn(mandatoryCount()), note:'Asistencia requerida', tone:'#e6a31a' }" />
          <ng-container *ngTemplateOutlet="kpi; context:{ icon:'check-circle-2', label:'Mis inscripciones', value:strn(myEnrollCount()), note:'Registradas', tone:'#dc5465' }" />
        </ng-template>
      </app-card>

      <ng-template #kpi let-icon="icon" let-label="label" let-value="value" let-note="note" let-tone="tone">
        <div class="flex items-center gap-3 min-w-0 px-4 py-3 border-r last:border-r-0" style="border-color:var(--gco-border)">
          <span class="shrink-0 grid place-items-center rounded-full" [style.width.px]="44" [style.height.px]="44" [style.background]="tone+'18'" [style.color]="tone"><app-icon [name]="icon" [size]="22" [strokeWidth]="2" /></span>
          <div class="min-w-0">
            <p class="text-[11px] font-semibold truncate" style="color:var(--gco-text-2)">{{ label }}</p>
            <p class="text-[24px] font-extrabold leading-tight tracking-tight" style="color:var(--gco-navy)">{{ value }}</p>
            <p class="text-[10px] font-semibold truncate" style="color:var(--gco-green-dark)">{{ note }}</p>
          </div>
        </div>
      </ng-template>

      <app-card *ngIf="filtersOpen()" class="p-4 mb-5 fade" style="display:block">
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.2fr_190px_190px_210px_230px_auto] gap-3 items-end">
          <label class="block">
            <span class="block text-xs font-semibold mb-1.5">Buscar</span>
            <span class="relative block"><app-icon name="search" [size]="15" class="absolute left-3 top-1/2 -translate-y-1/2" style="color:var(--gco-text-3)" /><input class="in pl-9" [value]="search()" (input)="search.set($any($event.target).value)" placeholder="Evento o área" /></span>
          </label>
          <label class="block"><span class="block text-xs font-semibold mb-1.5">Tipo</span><select class="in" [value]="type()" (change)="type.set($any($event.target).value)"><option value="todos">Todos</option><option *ngFor="let e of actEntries" [value]="e[0]">{{ e[1][0] }}</option></select></label>
          <label class="block"><span class="block text-xs font-semibold mb-1.5">Modalidad</span><select class="in" [value]="modality()" (change)="modality.set($any($event.target).value)"><option value="todas">Todas</option><option value="virtual">Virtual</option><option value="presencial">Presencial</option><option value="híbrida">Híbrida</option></select></label>
          <label class="block"><span class="block text-xs font-semibold mb-1.5">Estado del evento</span><select class="in" [value]="status()" (change)="status.set($any($event.target).value)"><option value="todos">Todos los estados</option><option *ngFor="let st of statusOptions()" [value]="st.key">{{ st.label }}</option></select></label>
          <label class="block"><span class="block text-xs font-semibold mb-1.5">Área promotora</span><select class="in" [value]="promoterArea()" (change)="promoterArea.set($any($event.target).value)"><option value="todas">Todas las áreas promotoras</option><option *ngFor="let a of promoterAreas()" [value]="a">{{ a }}</option></select></label>
          <button (click)="search.set(''); type.set('todos'); modality.set('todas'); status.set('todos'); promoterArea.set('todas')" class="fx inline-flex items-center justify-center gap-2 rounded-[10px] border px-4 py-2.5 text-sm font-semibold bg-white" style="border-color:var(--gco-border-strong)"><app-icon name="x" [size]="15" /> Limpiar</button>
        </div>
      </app-card>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div>
          <h2 class="text-base font-bold">{{ view() === 'semana' ? 'Vista semanal' : view() === 'mes' ? 'Vista mensual' : 'Listado de eventos' }}</h2>
          <p class="text-xs mt-0.5" style="color:var(--gco-text-3)">{{ filtered().length }} eventos según los filtros activos</p>
        </div>
        <div class="inline-flex rounded-[10px] border bg-white p-1 self-start" style="border-color:var(--gco-border-strong)">
          <button *ngFor="let v of views" (click)="view.set(v)" class="fx rounded-[8px] px-5 py-2 text-xs font-bold capitalize" [style.background]="view() === v ? 'var(--gco-green)' : ''" [style.color]="view() === v ? 'white' : 'var(--gco-text-2)'">{{ v }}</button>
        </div>
      </div>

      <!-- SEMANA -->
      <app-card *ngIf="view() === 'semana'" class="overflow-x-auto" style="display:block">
        <div class="min-w-[980px] grid" style="grid-template-columns:64px repeat(5, minmax(178px, 1fr))">
          <div class="border-b border-r bg-white" style="border-color:var(--gco-border)"></div>
          <div *ngFor="let day of days()" class="text-center py-3 border-b border-r last:border-r-0 bg-white" style="border-color:var(--gco-border)"><p class="text-xs font-bold capitalize">{{ weekday(day) }}</p><p class="text-sm font-extrabold mt-0.5">{{ day.getDate() }}</p></div>
          <ng-container *ngFor="let hour of hours()">
            <div class="text-[11px] text-right pr-2 pt-2 border-r border-b bg-white" [style.min-height.px]="76" style="border-color:var(--gco-border);color:var(--gco-text-3)">{{ hour > 12 ? (hour - 12) + ':00 p. m.' : hour + ':00' }}</div>
            <div *ngFor="let day of days()" class="relative border-r border-b last:border-r-0 p-1.5" [style.min-height.px]="76" [style.background]="hour % 2 ? '#fff' : '#fbfcfd'" style="border-color:var(--gco-border)">
              <button *ngFor="let item of slotsFor(dayIso(day), hour)" (click)="openEvent(item)" class="fx text-left w-full rounded-[8px] px-2.5 py-2 mb-1 border hover:-translate-y-0.5 transition-transform" [style.background]="calendarTheme(item).bg" [style.border-color]="calendarTheme(item).border" style="color:var(--gco-text)">
                <p class="text-[11px] font-extrabold" [style.color]="calendarTheme(item).fg">{{ item.start }} – {{ item.end }}</p>
                <p class="text-xs font-bold mt-0.5 line-clamp-2">{{ item.title }}</p>
                <p class="text-[9px] font-semibold mt-1 line-clamp-1" [style.color]="calendarTheme(item).fg">{{ lifecycleLabel(item.id) }}</p>
                <div class="flex items-center justify-between gap-2 mt-1"><span class="text-[10px] truncate">{{ activityLabel(item.type) }}</span><app-icon [name]="item.modality.toLowerCase().includes('virtual') ? 'monitor' : 'map-pin'" [size]="13" [style.color]="calendarTheme(item).fg" /></div>
              </button>
            </div>
          </ng-container>
        </div>
      </app-card>

      <!-- MES -->
      <app-card *ngIf="view() === 'mes'" class="overflow-hidden" style="display:block">
        <div class="grid grid-cols-7 bg-white border-b" style="border-color:var(--gco-border)"><div *ngFor="let d of monthDows" class="py-3 text-center text-xs font-bold">{{ d }}</div></div>
        <div class="grid grid-cols-7">
          <div *ngFor="let cell of monthCells()" class="min-h-[118px] p-2 border-r border-b" style="border-color:var(--gco-border)" [style.background]="cell.current ? '#fff' : '#f8fafc'">
            <span class="text-xs font-bold" [style.color]="cell.current ? 'var(--gco-text)' : 'var(--gco-text-3)'">{{ cell.date.getDate() }}</span>
            <div class="mt-1.5 space-y-1">
              <button *ngFor="let item of cell.items.slice(0,3)" (click)="openEvent(item)" class="w-full text-left rounded px-2 py-1 text-[10px] font-semibold truncate border" [style.background]="calendarTheme(item).bg" [style.border-color]="calendarTheme(item).border" [style.color]="calendarTheme(item).fg"><span class="block truncate">{{ item.start }} {{ item.title }}</span><span class="block text-[8px] mt-0.5 truncate">{{ lifecycleLabel(item.id) }}</span></button>
              <span *ngIf="cell.items.length > 3" class="text-[10px] font-semibold" style="color:var(--gco-text-3)">+{{ cell.items.length - 3 }} más</span>
            </div>
          </div>
        </div>
      </app-card>

      <!-- LISTA -->
      <app-card *ngIf="view() === 'lista'" class="overflow-hidden" style="display:block">
        <div class="divide-y" style="border-color:var(--gco-border)">
          <ng-container *ngIf="filteredSorted().length; else emptyList">
            <button *ngFor="let item of filteredSorted()" (click)="openEvent(item)" class="w-full text-left grid grid-cols-1 md:grid-cols-[120px_1fr_180px_150px] gap-3 items-center px-5 py-4 hover:bg-slate-50">
              <div><p class="text-xs font-bold">{{ listDate(item.date) }}</p><p class="text-[11px]" style="color:var(--gco-text-3)">{{ item.start }} – {{ item.end }}</p></div>
              <div><p class="font-bold text-sm">{{ item.title }}</p><p class="text-xs mt-0.5" style="color:var(--gco-text-2)">{{ item.area }}</p><app-event-lifecycle *ngIf="isManagement() && eventById(item.id)" [event]="eventById(item.id)" [attendanceCount]="attendanceCount(item.id)" [compact]="true" /></div>
              <span class="inline-flex items-center gap-2 text-xs font-semibold" [style.color]="calendarTheme(item).fg"><span class="w-2 h-2 rounded-full" [style.background]="calendarTheme(item).fg"></span>{{ activityLabel(item.type) }}</span>
              <ng-container *ngIf="eventById(item.id)">
                <app-chip *ngIf="isManagement()" [tone]="life(item.id).tone">{{ life(item.id).principal }}{{ life(item.id).subestado ? ' · ' + life(item.id).subestado : '' }}</app-chip>
                <app-chip *ngIf="!isManagement()" [tone]="eventById(item.id).estado === 'inscripciones_abiertas' ? 'green' : isMandatory(eventById(item.id)) ? 'amber' : 'neutral'">{{ lifecycleLabel(item.id) }}</app-chip>
              </ng-container>
            </button>
          </ng-container>
          <ng-template #emptyList><div class="py-16 text-center"><app-icon name="calendar-days" [size]="34" class="mx-auto mb-3" style="color:var(--gco-text-3)" /><p class="font-bold">No hay eventos con estos filtros</p></div></ng-template>
        </div>
      </app-card>

      <div class="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-4 rounded-[12px] border bg-white px-4 py-3" style="border-color:var(--gco-border)">
        <span *ngFor="let l of legend()" class="inline-flex items-center gap-2 text-[11px] font-semibold"><span class="w-2.5 h-2.5 rounded-full" [style.background]="l.fg"></span>{{ l.label }}</span>
        <span class="inline-flex items-center gap-2 text-[11px] font-semibold"><app-icon name="monitor" [size]="14" /> Virtual</span>
        <span class="inline-flex items-center gap-2 text-[11px] font-semibold"><app-icon name="map-pin" [size]="14" /> Presencial</span>
      </div>

      <!-- MODAL DETALLE -->
      <div *ngIf="selected()" class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <button class="absolute inset-0 bg-slate-950/45" (click)="selected.set(null)" aria-label="Cerrar detalle"></button>
        <div class="relative w-full max-w-lg rounded-[16px] bg-white p-6 shadow-2xl fade">
          <button (click)="selected.set(null)" class="absolute right-4 top-4 grid place-items-center rounded-full bg-slate-100" [style.width.px]="32" [style.height.px]="32"><app-icon name="x" [size]="16" /></button>
          <img [src]="selectedImg()" alt="Pieza del evento" class="w-full h-40 object-cover rounded-xl mb-4" />
          <p class="text-xs font-bold mb-2" [style.color]="typeTheme(selected().type).fg">{{ activityLabel(selected().type) }}</p>
          <h3 class="text-xl font-extrabold pr-8">{{ selected().title }}</h3>
          <p class="text-sm mt-1" style="color:var(--gco-text-2)">{{ selected().area }}</p>
          <div class="grid grid-cols-2 gap-3 mt-5">
            <div class="rounded-[10px] bg-slate-50 p-3"><p class="text-[10px] font-semibold text-slate-500">Fecha y hora</p><p class="text-sm font-bold mt-1">{{ longDate(selected().date) }}</p><p class="text-xs mt-1">{{ selected().start }} – {{ selected().end }}</p></div>
            <div class="rounded-[10px] bg-slate-50 p-3"><p class="text-[10px] font-semibold text-slate-500">Modalidad y lugar</p><p class="text-sm font-bold mt-1">{{ selected().modality }}</p><p class="text-xs mt-1">{{ selected().location }}</p></div>
          </div>
          <div *ngIf="isManagement() && eventById(selected().id)" class="mt-5"><app-event-lifecycle [event]="eventById(selected().id)" [attendanceCount]="attendanceCount(selected().id)" /></div>
          <div *ngIf="!isManagement() && eventById(selected().id)" class="mt-5 space-y-4">
            <div class="flex flex-wrap gap-2">
              <app-chip *ngIf="eventById(selected().id).estado === 'inscripciones_abiertas'" tone="green">Inscripción activa</app-chip>
              <app-chip *ngIf="isMandatory(eventById(selected().id))" tone="amber">Asistencia obligatoria</app-chip>
              <app-chip *ngIf="currentEnrollment()" [tone]="currentEnrollment().approvalState === 'pendiente' ? 'amber' : currentEnrollment().approvalState === 'rechazado' || currentEnrollment().approvalState === 'rechazada' ? 'red' : 'blue'">{{ enrollmentStatusLabel(currentEnrollment()) }}</app-chip>
              <app-chip *ngIf="personalStatusKey(eventById(selected().id)) === 'confirmar_asistencia'" tone="amber">Pendiente de confirmar asistencia</app-chip>
              <app-chip *ngIf="personalStatusKey(eventById(selected().id)) === 'asistencia_confirmada'" tone="green">Asistencia confirmada</app-chip>
              <app-chip *ngIf="!currentEnrollment() && isInvited(eventById(selected().id))" tone="purple">Invitado por el área promotora</app-chip>
            </div>
            <div class="rounded-[12px] border p-4" style="border-color:var(--gco-border)">
              <p class="font-bold text-sm mb-2">Objetivo y detalle del evento</p>
              <p class="text-sm font-semibold mb-2">{{ modelText(selected().id, 'objetivo', 'Conoce el propósito y valida tu disponibilidad antes de inscribirte.') }}</p>
              <p class="text-sm" style="color:var(--gco-text-2)">{{ modelText(selected().id, 'descripcion', 'Consulta la fecha, modalidad y condiciones antes de inscribirte.') }}</p>
            </div>
            <div *ngIf="sessionsOf(selected().id).length">
              <p class="font-bold text-sm mb-2">Selecciona la sesión para inscribirte o confirmar asistencia</p>
              <div class="space-y-2">
                <label *ngFor="let session of sessionsOf(selected().id)" class="flex items-start gap-2 rounded-lg border p-3 text-sm" style="border-color:var(--gco-border)">
                  <input type="checkbox" [checked]="selectedSessions().includes(sessionId(session))" (change)="toggleSession(sessionId(session), $any($event.target).checked)" />
                  <span><b>{{ session.nombre || 'Sesión' }}</b><br />{{ session.fecha || selected().date }} · {{ session.horaInicio || session.ini || selected().start }} – {{ session.horaFin || session.fin || selected().end }}</span>
                </label>
              </div>
            </div>
            <div *ngIf="feedback()" class="rounded-lg p-3 text-sm" style="background:var(--gco-green-soft)">{{ feedback() }}</div>
          </div>
          <div class="flex items-center justify-end gap-3 mt-5">
            <app-btn *ngIf="!isManagement() && personalStatusKey(eventById(selected().id)) === 'confirmar_asistencia'" icon="user-check" (clicked)="confirmAttendance()">Confirmar asistencia</app-btn>
            <app-btn *ngIf="!isManagement() && !currentEnrollment() && eventById(selected().id)?.estado === 'inscripciones_abiertas'" icon="user-check" (clicked)="enrollSelected()">Inscribirme</app-btn>
            <button *ngIf="isManagement()" (click)="router.navigateByUrl('/evento/' + selected().id)" class="fx inline-flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-sm font-bold text-white" style="background:var(--gco-navy)">Ver detalle <app-icon name="bar-chart-3" [size]="15" /></button>
          </div>
        </div>
      </div>
    </main>
  `,
})
export class CalendarioComponent {
  cx = cx
  actEntries = Object.entries(ACT)
  views: CalendarView[] = ['semana', 'mes', 'lista']
  monthDows = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  mfp = monthFromPeriod
  typeTheme = getTypeTheme
  activityLabel = getActivityLabel

  view = signal<CalendarView>('semana')
  filtersOpen = signal(false)
  search = signal('')
  type = signal('todos')
  modality = signal('todas')
  status = signal('todos')
  promoterArea = signal('todas')
  selected = signal<CalendarItem | null>(null)
  selectedSessions = signal<string[]>([])
  feedback = signal('')
  anchor = signal<Date>(new Date())

  constructor(public store: GcoStore, public router: Router) {
    this.anchor.set(monthFromPeriod(this.store.state().session.periodo))
  }

  period = computed(() => this.store.state().session.periodo)
  role = computed(() => this.store.state().session.role)
  userId = computed(() => this.store.state().session.userId)
  isManagement = computed(() => this.role() === Role.ForPlus || this.role() === Role.AreaPromotora)

  private publicStates = new Set(['aprobado', 'aprobado_condicionado', 'publicado', 'inscripciones_abiertas', 'inscripciones_cerradas', 'gestion_participantes', 'en_aprobacion', 'cupos_asignados', 'citacion_pendiente', 'citado', 'en_ejecucion', 'pendiente_cierre', 'cerrado', 'reprogramado', 'cancelado'])
  events = computed(() => {
    const all = sel.events(this.store.state())
    return this.isManagement() ? all : all.filter((e) => this.publicStates.has(e.estado))
  })
  enrollments = computed(() => this.store.state().enrollments)
  attendance = computed(() => this.store.state().attendance)
  statusOptions = computed(() => {
    if (!this.isManagement()) return [
      { key: 'disponible', label: 'Disponible para inscripción' },
      { key: 'inscrito', label: 'Inscrito' },
      { key: 'pendiente_aprobacion', label: 'Pendiente de aprobación' },
      { key: 'aprobada', label: 'Participación aprobada' },
      { key: 'rechazada', label: 'Participación rechazada' },
      { key: 'confirmar_asistencia', label: 'Confirmar asistencia' },
      { key: 'asistencia_confirmada', label: 'Asistencia confirmada' },
      { key: 'obligatoria', label: 'Asistencia obligatoria' },
      { key: 'inscripciones_cerradas', label: 'Inscripciones cerradas' },
      { key: 'proximo', label: 'Próximo' },
      { key: 'finalizado', label: 'Finalizado' },
      { key: 'cancelado', label: 'Cancelado' },
    ]
    const seen=new Map<string,string>(); this.events().forEach((e:any)=>{ const l=getEventLifecycle(e, this.attendance().filter((a:any)=>a.eventId===e.id).length); seen.set(l.key, l.subestado ? `${l.principal} · ${l.subestado}` : l.principal) }); return [...seen].map(([key,label])=>({key,label}))
  })
  promoterAreas = computed(() => [...new Set(this.events().map((e:any)=>e.areaPromotora || e.area).filter(Boolean))].sort())

  items = computed(() => this.events().map((e, i) => itemFromEvent(e, i, this.anchor())))
  filtered = computed(() =>
    this.items().filter((item) => {
      const haystack = `${item.title} ${item.area}`.toLowerCase()
      return (
        (!this.search() || haystack.includes(this.search().toLowerCase())) &&
        (this.type() === 'todos' || item.type === this.type()) &&
        (this.modality() === 'todas' || item.modality.toLowerCase().includes(this.modality())) &&
        (this.status() === 'todos' || (this.isManagement() ? getEventLifecycle(this.events().find((e:any)=>e.id===item.id)!, this.attendance().filter((a:any)=>a.eventId===item.id).length).key : this.personalStatusKey(this.events().find((e:any)=>e.id===item.id)!)) === this.status()) &&
        (this.promoterArea() === 'todas' || ((this.events().find((e:any)=>e.id===item.id) as any)?.areaPromotora || item.area) === this.promoterArea())
      )
    }),
  )
  filteredSorted = computed(() => [...this.filtered()].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)))

  days = computed(() => {
    const weekStart = startOfWeek(this.anchor())
    return Array.from({ length: 5 }, (_, i) => addDays(weekStart, i))
  })
  hours = computed(() => Array.from({ length: 10 }, (_, i) => i + 7))
  monthLabel = computed(() => this.anchor().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }))

  monthItems = computed(() =>
    this.filtered().filter((i) => {
      const d = new Date(`${i.date}T12:00:00`)
      return d.getMonth() === this.anchor().getMonth() && d.getFullYear() === this.anchor().getFullYear()
    }),
  )
  monthCells = computed(() => {
    const anchor = this.anchor()
    const items = this.monthItems()
    return Array.from({ length: 42 }, (_, index) => {
      const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
      const offset = (first.getDay() || 7) - 1
      const date = new Date(anchor.getFullYear(), anchor.getMonth(), index - offset + 1)
      const current = date.getMonth() === anchor.getMonth()
      const dayItems = items.filter((i) => i.date === iso(date))
      return { date, current, items: dayItems }
    })
  })

  totalHours = computed(() =>
    this.filtered().reduce((sum, item) => {
      const [sh, sm] = item.start.split(':').map(Number)
      const [eh, em] = item.end.split(':').map(Number)
      return sum + Math.max(0, eh + em / 60 - sh - sm / 60)
    }, 0),
  )
  hoursLabel = computed(() => this.totalHours().toFixed(this.totalHours() % 1 ? 1 : 0))
  areasCount = computed(() => new Set(this.filtered().map((i) => i.area)).size)
  approvedCount = computed(() => this.filtered().filter((i) => i.approved).length)
  pctApproved = computed(() => Math.round((this.approvedCount() / this.filtered().length) * 100))
  peopleImpacted = computed(() => this.filtered().reduce((s, i) => s + i.people, 0).toLocaleString('es-CO'))
  openEnrollCount = computed(() => this.events().filter((e) => e.estado === 'inscripciones_abiertas').length)
  mandatoryCount = computed(() => this.events().filter((e) => this.isMandatory(e)).length)
  myEnrollCount = computed(() => this.enrollments().filter((e) => e.userId === this.userId() && e.estadoInscripcion !== 'cancelado').length)

  legend = computed(() => {
    if (this.isManagement()) {
      return [
        { label: 'Borrador', ...MANAGEMENT_STATE_THEME['borrador'] },
        { label: 'En revisión', ...MANAGEMENT_STATE_THEME['en_revision'] },
        { label: 'Devuelto para ajustes', ...MANAGEMENT_STATE_THEME['devuelto'] },
        { label: 'Aplazado', ...MANAGEMENT_STATE_THEME['reprogramado'] },
        { label: 'Aprobado / publicado', ...MANAGEMENT_STATE_THEME['aprobado'] },
        { label: 'En inscripción', ...MANAGEMENT_STATE_THEME['inscripciones_abiertas'] },
        { label: 'Inscripciones cerradas', ...MANAGEMENT_STATE_THEME['inscripciones_cerradas'] },
        { label: 'Pendiente de ejecución', ...MANAGEMENT_STATE_THEME['cupos_asignados'] },
        { label: 'Pendiente de cierre', ...MANAGEMENT_STATE_THEME['pendiente_cierre'] },
        { label: 'Cerrado', ...MANAGEMENT_STATE_THEME['cerrado'] },
        { label: 'Rechazado', ...MANAGEMENT_STATE_THEME['rechazado'] },
        { label: 'Cancelado', ...MANAGEMENT_STATE_THEME['cancelado'] },
      ]
    }
    return [
      { label: 'Disponible para inscripción', ...PERSONAL_THEME['disponible'] },
      { label: 'Inscrito / aprobado', ...PERSONAL_THEME['inscrito'] },
      { label: 'Pendiente de aprobación', ...PERSONAL_THEME['pendiente'] },
      { label: 'Participación rechazada', ...PERSONAL_THEME['rechazado'] },
      { label: 'Confirmar asistencia', ...PERSONAL_THEME['confirmar'] },
      { label: 'Asistencia confirmada', ...PERSONAL_THEME['confirmada'] },
      { label: 'Asistencia obligatoria', ...PERSONAL_THEME['obligatorio'] },
      { label: 'Finalizado / cancelado', ...PERSONAL_THEME['neutro'] },
    ]
  })

  currentEnrollment = computed(() => {
    const s = this.selected()
    if (!s) return undefined
    return this.enrollments().find((en) => en.eventId === s.id && en.userId === this.userId() && en.estadoInscripcion !== 'cancelado')
  })

  strn = (n: number) => String(n)
  dayIso = (d: Date) => iso(d)
  weekday = (d: Date) => d.toLocaleDateString('es-CO', { weekday: 'long' })
  listDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })
  longDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
  slotsFor = (dayIso: string, hour: number) => this.filtered().filter((item) => item.date === dayIso && Number(item.start.split(':')[0]) === hour)

  move(dir: number) {
    const d = new Date(this.anchor())
    if (this.view() === 'semana') d.setDate(d.getDate() + dir * 7)
    else d.setMonth(d.getMonth() + dir)
    this.anchor.set(d)
  }
  openEvent(item: CalendarItem) {
    this.selected.set(item)
    this.selectedSessions.set([])
    this.feedback.set('')
  }
  eventById = (id: string): any => this.events().find((e) => e.id === id)
  attendanceCount = (id: string) => this.attendance().filter((a) => a.eventId === id).length
  isMandatory = (event?: any) => {
    if (!event) return false
    const model = (event.model || {}) as Record<string, unknown>
    return model['obligatorio'] === true || model['esObligatorio'] === true || event.tipo === 'normativa' || event.tipo === 'corporativa'
  }
  isInvited = (event?: any) => {
    if (!event) return false
    const model = (event.model || {}) as any
    const currentUser = USERS[this.userId()]
    return (model.invitadosIds || []).includes(this.userId()) || (model.invitadosCorreos || []).includes(currentUser?.correo)
  }
  personalEnrollment = (eventId: string) => this.enrollments().find((en) => en.eventId === eventId && en.userId === this.userId() && en.estadoInscripcion !== 'cancelado')
  enrollmentStatusLabel(enrollment: any): string {
    if (!enrollment) return ''
    if (enrollment.approvalState === 'pendiente') return 'Participación pendiente de aprobación del líder'
    if (enrollment.approvalState === 'rechazado' || enrollment.approvalState === 'rechazada' || enrollment.estadoCupo === 'rechazado') return 'Participación rechazada por el líder'
    if (enrollment.approvalState === 'aprobado' || enrollment.approvalState === 'aprobada' || enrollment.estadoCupo === 'aprobado') return 'Participación aprobada por el líder'
    if (enrollment.approvalState === 'no_requiere') return 'Participación confirmada'
    return 'Participación registrada'
  }
  personalStatusKey(event: any): string {
    if (!event) return 'proximo'
    if (event.estado === 'cancelado') return 'cancelado'
    if (event.estado === 'cerrado') return 'finalizado'
    const enrollment: any = this.personalEnrollment(event.id)
    const attendance = this.attendance().find((a:any) => a.eventId === event.id && a.userId === this.userId())
    const confirmationEnabled = this.store.isAttendanceConfirmationOpen(event.id)
    if (attendance?.estado === 'asistio' && attendance?.confirmadaPorParticipante) return 'asistencia_confirmada'
    if ((event.model as any)?.demoConfirmacionSiempreActiva === true && this.isInvited(event) && !attendance?.confirmadaPorParticipante) return 'confirmar_asistencia'
    if (confirmationEnabled && enrollment && enrollment.estadoAsistencia === 'pendiente') return 'confirmar_asistencia'
    if (enrollment?.approvalState === 'rechazado' || enrollment?.estadoCupo === 'rechazado') return 'rechazada'
    if (enrollment?.approvalState === 'pendiente') return 'pendiente_aprobacion'
    if (enrollment?.approvalState === 'aprobado' || enrollment?.estadoCupo === 'aprobado') return 'aprobada'
    if (enrollment) return 'inscrito'
    if (this.isMandatory(event) || this.isInvited(event)) return 'obligatoria'
    if (event.estado === 'inscripciones_abiertas') return 'disponible'
    if (event.estado === 'inscripciones_cerradas') return 'inscripciones_cerradas'
    return 'proximo'
  }
  personalStatusLabel(event: any): string {
    const labels: Record<string,string> = { confirmar_asistencia:'Confirmar asistencia', asistencia_confirmada:'Asistencia confirmada', disponible:'Disponible para inscripción', inscrito:'Inscrito', pendiente_aprobacion:'Pendiente de aprobación', aprobada:'Participación aprobada', rechazada:'Participación rechazada', obligatoria:'Asistencia obligatoria', inscripciones_cerradas:'Inscripciones cerradas', proximo:'Próximo', finalizado:'Finalizado', cancelado:'Cancelado' }
    return labels[this.personalStatusKey(event)] || 'Próximo'
  }
  life = (id: string) => getEventLifecycle(this.eventById(id), this.attendanceCount(id))
  lifecycleLabel = (id: string) => {
    const event = this.eventById(id)
    if (!event) return ''
    if (!this.isManagement()) return this.personalStatusLabel(event)
    const life = getEventLifecycle(event, this.attendanceCount(id))
    return `${life.principal}${life.subestado ? ` · ${life.subestado}` : ''}`
  }
  calendarTheme = (item: CalendarItem): Theme => {
    const event = this.eventById(item.id)
    if (!event) return DEFAULT_TYPE_THEME
    if (this.isManagement()) return MANAGEMENT_STATE_THEME[event.estado] ?? MANAGEMENT_STATE_THEME['aprobado']
    const key = this.personalStatusKey(event)
    if (key === 'confirmar_asistencia') return PERSONAL_THEME['confirmar']
    if (key === 'asistencia_confirmada') return PERSONAL_THEME['confirmada']
    if (key === 'pendiente_aprobacion') return PERSONAL_THEME['pendiente']
    if (key === 'rechazada') return PERSONAL_THEME['rechazado']
    if (key === 'obligatoria') return PERSONAL_THEME['obligatorio']
    if (key === 'disponible' || key === 'inscripciones_cerradas') return PERSONAL_THEME['disponible']
    if (key === 'inscrito' || key === 'aprobada') return PERSONAL_THEME['inscrito']
    return PERSONAL_THEME['neutro']
  }
  selectedImg = () => {
    const model = (this.eventById(this.selected()!.id)?.model || {}) as any
    return model.piezaEvento?.urlTemporal || model.piezaUrl || model.imagen || '/placeholder.jpg'
  }
  modelText = (id: string, key: string, fallback: string) => String((this.eventById(id)?.model || {})[key] || fallback)
  sessionsOf = (id: string): any[] => this.eventById(id)?.sesiones || []
  sessionId = (session: any) => session.id || session.nombre
  toggleSession(id: string, checked: boolean) {
    this.selectedSessions.set(checked ? [...this.selectedSessions(), id] : this.selectedSessions().filter((x) => x !== id))
  }
  confirmAttendance() {
    const s = this.selected(); if (!s) return
    const sessions = this.sessionsOf(s.id)
    if (sessions.length > 1 && this.selectedSessions().length !== 1) { this.feedback.set('Selecciona una sola sesión para confirmar tu asistencia.'); return }
    const sessionId = this.selectedSessions()[0] || (sessions[0] ? this.sessionId(sessions[0]) : undefined)
    const ok = this.store.confirmOwnAttendance(s.id, this.userId(), this.userId(), sessionId)
    this.feedback.set(ok ? 'Tu asistencia quedó confirmada.' : 'La confirmación de asistencia no está habilitada para este evento.')
  }
  enrollSelected() {
    const s = this.selected()
    if (!s) return
    const event = this.eventById(s.id)
    if (!event) return
    const sessionIds = this.selectedSessions().length ? this.selectedSessions() : (event.sesiones || []).map((session: any) => session.id || session.nombre)
    if (hasUserScheduleConflict(event, this.userId(), this.events(), this.enrollments())) {
      this.feedback.set('No puedes inscribirte todavía: ya tienes otro evento en la misma fecha y hora.')
      return
    }
    const result = this.store.enroll(event.id, this.userId(), sessionIds, { confirmaDisponibilidad: true, aceptaPoliticaCancelacion: true, aceptaNoGarantiaCupo: true } as any)
    this.feedback.set(result ? 'Inscripción registrada correctamente. Tu líder recibió un aviso informativo; no requiere decisión salvo que el área promotora solicite aprobación formal.' : 'No fue posible registrar la inscripción o ya tienes una inscripción activa.')
  }
}
