import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { RouterLink } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, ChipComponent, StatusChipComponent, BtnComponent, BtnSoftComponent } from '../ui/ui'
import { ACT, AREAS, CAPACIDAD_MENSUAL_HORAS, ES, Role, USERS, type EventStatus, type ActivityType } from '../core/domain'
import { GcoStore, sel } from '../core/store'
import {
  KpiComponent, ProgressComponent, CalcHelpComponent,
  MONTH_META, PERIOD_MONTH, PROMOTER_ANNUAL_GOALS, PERSONAL_HISTORY, palette,
  inputStyle, pct, eventHours, statusFor,
} from './operations-shared'

/* =========================================================================
   Aprobaciones e histórico de mi equipo
   ========================================================================= */
@Component({
  selector: 'app-approvals-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent],
  template: `
    <app-page-header title="Aprobaciones e histórico de mi equipo" sub="Solo ves eventos en los que tus talentos fueron invitados o se inscribieron, y las solicitudes de aprobación asignadas a tu correo.">
      <app-btn-soft right (click)="exportExcel()">Exportar Excel</app-btn-soft>
    </app-page-header>

    <app-card class="p-5 mb-4" style="display:block">
      <h3 class="font-bold mb-1">Pendientes asignadas a ti</h3>
      <p class="text-xs mb-3" style="color:var(--gco-text-3)">Estas solicitudes sí requieren una decisión formal.</p>
      <ng-container *ngFor="let a of vm().pendingActionable">
        <div class="py-4 border-t">
          <div class="flex flex-col md:flex-row md:items-center gap-3">
            <div class="flex-1"><b>{{ a.ev?.nombre || 'Evento' }}</b>
              <div class="text-xs">{{ a.people }} · {{ a.ev?.fecha || 'Sin fecha' }} · vence {{ a.raw.fechaLimite || 'sin fecha' }}</div>
            </div>
            <app-btn [sm]="true" (click)="approve(a.raw.id)">Aprobar</app-btn>
            <app-btn-soft [sm]="true" (click)="toggleReject(a.raw.id)">Rechazar</app-btn-soft>
          </div>
          <div *ngIf="rejectOpen() === a.raw.id" class="mt-3 ml-auto max-w-xl rounded-xl border p-4 space-y-3" style="background:var(--gco-surface-2)">
            <b class="text-sm">¿Cómo deseas rechazar?</b>
            <textarea [style]="inputStyle" placeholder="Comentarios obligatorios" [value]="form(a.raw.id).obs" (input)="setForm(a.raw.id,'obs',$any($event.target).value)"></textarea>
            <div class="grid sm:grid-cols-2 gap-3">
              <input type="date" [style]="inputStyle" [value]="form(a.raw.id).fecha" (input)="setForm(a.raw.id,'fecha',$any($event.target).value)"/>
              <input type="time" [style]="inputStyle" [value]="form(a.raw.id).hora" (input)="setForm(a.raw.id,'hora',$any($event.target).value)"/>
            </div>
            <p class="text-[11px]" style="color:var(--gco-text-3)">Deja fecha y hora vacías para rechazar solo con comentarios. Complétalas si deseas proponer una nueva programación.</p>
            <div class="flex justify-end gap-2">
              <app-btn-soft [sm]="true" (click)="rejectOpen.set(null)">Cancelar</app-btn-soft>
              <app-btn-soft [sm]="true" (click)="confirmReject(a.raw.id)">{{ form(a.raw.id).fecha && form(a.raw.id).hora ? 'Rechazar y proponer fecha' : 'Confirmar rechazo' }}</app-btn-soft>
            </div>
          </div>
        </div>
      </ng-container>
      <p *ngIf="!vm().pendingActionable.length" class="text-sm">No tienes aprobaciones pendientes.</p>
    </app-card>

    <app-card class="p-4 mb-4" style="display:block">
      <div class="grid md:grid-cols-2 gap-3">
        <div><label class="text-xs font-bold">Colaborador</label>
          <select [value]="person()" (change)="person.set($any($event.target).value)" [style]="inputStyle">
            <option value="todas">Todos</option>
            <option *ngFor="let id of vm().people" [value]="id">{{ nombre(id) }}</option>
          </select>
        </div>
        <div><label class="text-xs font-bold">Periodo</label>
          <select [value]="period()" (change)="period.set($any($event.target).value)" [style]="inputStyle">
            <option value="todos">Todos</option>
            <option *ngFor="let p of vm().periods" [value]="p">{{ p }}</option>
          </select>
        </div>
      </div>
    </app-card>

    <app-card class="overflow-x-auto" style="display:block">
      <table class="w-full text-sm">
        <thead><tr style="background:var(--gco-surface-2)">
          <th *ngFor="let h of headers" class="p-3 text-left">{{ h }}</th>
        </tr></thead>
        <tbody>
          <tr *ngFor="let x of vm().rows" class="border-t">
            <td class="p-3 font-bold">{{ nombre(x.en.userId) }}</td>
            <td class="p-3">{{ x.ev?.nombre }}</td>
            <td class="p-3">{{ x.ev?.periodo }}</td>
            <td class="p-3">{{ activityLabel(x.ev?.tipo) }}</td>
            <td class="p-3">{{ x.ev?.model?.obligatorio ? 'Sí' : 'No' }}</td>
            <td class="p-3">{{ x.hours.toFixed(1) }} h</td>
            <td class="p-3">{{ x.ap?.estado || x.en.approvalState }}
              <div *ngIf="x.ap?.respuestas?.length" class="text-[10px] mt-1">{{ x.respText }}</div>
            </td>
            <td class="p-3">{{ x.at?.estado || 'Pendiente' }}</td>
          </tr>
        </tbody>
      </table>
      <div *ngIf="!vm().rows.length" class="p-10 text-center">No hay eventos de tu equipo con estos filtros.</div>
    </app-card>`,
})
export class ApprovalsScreenComponent {
  readonly inputStyle = inputStyle
  readonly ACT = ACT
  activityLabel(type: ActivityType | undefined): string {
    return type ? ACT[type]?.[0] || type : '—'
  }
  headers = ['Colaborador', 'Evento', 'Periodo', 'Tipo', 'Obligatorio', 'Horas', 'Aprobación', 'Asistencia']
  person = signal('todas')
  period = signal('todos')
  rejectOpen = signal<string | null>(null)
  reschedule = signal<Record<string, { fecha: string; hora: string; obs: string }>>({})

  constructor(public store: GcoStore) {}
  nombre = (id: string) => USERS[id]?.nombre || id
  form(id: string) { return this.reschedule()[id] || { fecha: '', hora: '', obs: '' } }
  setForm(id: string, key: 'fecha' | 'hora' | 'obs', value: string) {
    this.reschedule.update((r) => ({ ...r, [id]: { ...this.form(id), [key]: value } }))
  }
  toggleReject(id: string) { this.rejectOpen.set(this.rejectOpen() === id ? null : id) }

  vm = computed(() => {
    const state = this.store.state()
    const currentUser = USERS[state.session.userId]
    const { approvals, enrollments, events, attendance } = state
    const teamMembers = sel.team(state).members
    const teamIds = teamMembers.map((m) => Object.values(USERS).find((u) => u.nombre === m.nombre)?.id).filter(Boolean) as string[]
    const assignedApprovals = approvals.filter((a) => a.correosAprobadores.includes(currentUser?.correo || ''))
    const assignedUserIds = new Set(assignedApprovals.flatMap((a) => a.userIds))
    const visibleUserIds = currentUser?.roles.includes('lider' as any) ? new Set(teamIds) : assignedUserIds

    const baseRows = enrollments.map((en) => {
      const ev = events.find((e) => e.id === en.eventId)
      const ap = approvals.find((a) => a.enrollmentIds.includes(en.id))
      const at = attendance.find((a) => a.eventId === en.eventId && a.userId === en.userId)
      const hours = Math.max(0, en.capacidadProyectada - en.capacidadAntes)
      const respText = ap?.respuestas?.length ? ap.respuestas.map((r: any) => `${r.decision}: ${r.observacion || 'sin comentario'}`).join(' · ') : ''
      return { en, ev, ap, at, hours, respText }
    }).filter((x) => visibleUserIds.has(x.en.userId))

    const people = Array.from(new Set(baseRows.map((x) => x.en.userId)))
    const periods = Array.from(new Set(baseRows.map((x) => x.ev?.periodo).filter(Boolean))) as string[]
    const rows = baseRows.filter((x) => (this.person() === 'todas' || x.en.userId === this.person()) && (this.period() === 'todos' || x.ev?.periodo === this.period()))
    const pendingActionable = assignedApprovals.filter((a) => a.estado === 'pendiente').map((a) => ({
      raw: a, ev: events.find((e) => e.id === a.eventId), people: a.userIds.map((id) => USERS[id]?.nombre || id).join(', '),
    }))
    return { rows, people, periods, pendingActionable, currentUserCorreo: currentUser?.correo || 'aprobador' }
  })

  approve(id: string) { this.store.respondApproval(id, this.vm().currentUserCorreo, 'aprobada', 'Aprobado desde la app') }
  confirmReject(id: string) {
    const f = this.form(id); if (!f.obs.trim()) return
    this.store.respondApproval(id, this.vm().currentUserCorreo, f.fecha && f.hora ? 'reprogramada' : 'rechazada', f.obs, f.fecha || undefined, f.hora || undefined)
    this.rejectOpen.set(null)
  }
  exportExcel() {
    const rows = this.vm().rows
    const headers = ['Colaborador','Evento','Periodo','Tipo','Obligatorio','Horas','Aprobación','Asistencia']
    const body = rows.map((x) => [USERS[x.en.userId]?.nombre, x.ev?.nombre, x.ev?.periodo, x.ev?.tipo ? ACT[x.ev.tipo as ActivityType][0] : '', (x.ev?.model as any)?.obligatorio ? 'Sí' : 'No', x.hours, x.ap?.estado || x.en.approvalState, x.at?.estado || 'Pendiente'])
    const esc = (v: any) => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    const html = `<html><head><meta charset="utf-8"></head><body><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' })); a.download = 'historico-equipo.xls'; a.click(); URL.revokeObjectURL(a.href)
  }
}

/* =========================================================================
   Tendencia histórica (usada por el panel For+)
   ========================================================================= */
@Component({
  selector: 'app-historical-trend',
  standalone: true,
  imports: [CommonModule, ProgressComponent],
  template: `
    <div class="space-y-3">
      <div *ngFor="let r of rows()">
        <div class="flex justify-between text-xs mb-1"><span>{{ r.label }}</span><span>{{ r.programmed.toFixed(1) }} h prog. · {{ r.executed.toFixed(1) }} h ejec. · {{ r.attendees }} asistentes</span></div>
        <div class="grid gap-1">
          <app-progress [value]="pct(r.programmed, r.max)"></app-progress>
          <div class="h-1.5 rounded-full overflow-hidden" style="background:var(--gco-surface-2)"><div class="h-full rounded-full" [style.width.%]="pct(r.executed, r.max)" style="background:var(--gco-green)"></div></div>
        </div>
      </div>
    </div>`,
})
export class HistoricalTrendComponent {
  area = signal('todas')
  pct = pct
  constructor(public store: GcoStore) {}
  rows = computed(() => {
    const s = this.store.state()
    const raw = MONTH_META.map(([month, label]) => {
      const events = s.events.filter((e: any) => (this.area() === 'todas' || e.areaPromotora === this.area()) && ((e.fecha && e.fecha.slice(5, 7) === month) || (!e.fecha && PERIOD_MONTH[e.periodo || ''] === month)))
      const ids = new Set(events.map((e: any) => e.id))
      const programmed = events.reduce((acc: number, e: any) => acc + eventHours(e), 0)
      const executed = s.attendance.filter((a: any) => ids.has(a.eventId) && ['asistio', 'Asistió'].includes(a.estado)).reduce((acc: number, a: any) => acc + Number(a.horasEjecutadas || 0), 0)
      const attendees = s.attendance.filter((a: any) => ids.has(a.eventId) && ['asistio', 'Asistió'].includes(a.estado)).length
      return { label, programmed, executed, attendees }
    })
    const max = Math.max(1, ...raw.flatMap((r) => [r.programmed, r.executed]))
    return raw.map((r) => ({ ...r, max }))
  })
}

/* =========================================================================
   Radiografía personal
   ========================================================================= */
@Component({
  selector: 'app-personal-capacity',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, ChipComponent, IconComponent, CalcHelpComponent],
  template: `
    <app-page-header title="Radiografía de mi capacidad" sub="Compara lo que tenías proyectado consumir con las horas realmente ejecutadas y entiende en qué estás concentrando tu aprendizaje.">
      <div right class="flex items-end gap-3">
        <label class="block"><span class="block text-[11px] font-bold mb-1" style="color:var(--gco-text-3)">Año</span><select class="px-3 py-2 rounded-xl border bg-white" [value]="selectedYear()" (change)="selectedYear.set(+$any($event.target).value)"><option *ngFor="let y of yearOptions" [value]="y">{{ y }}</option></select></label>
        <button (click)="help.set(true)" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold" style="background:var(--gco-surface)"><app-icon name="info" [size]="17"></app-icon>¿Cómo se calcula?</button>
      </div>
    </app-page-header>
    <app-calc-help [open]="help()" [closedFn]="closeHelp" mode="personal"></app-calc-help>

    <div class="grid md:grid-cols-2 xl:grid-cols-[1.15fr_repeat(5,1fr)] gap-3 mb-4">
      <app-card class="p-5 flex items-center gap-4" style="display:flex">
        <img [src]="vm().user?.foto || '/placeholder-user.jpg'" class="w-20 h-20 rounded-full object-cover border-4" style="border-color:var(--gco-green-soft)"/>
        <div><div class="text-xs uppercase" style="color:var(--gco-text-3)">Colaborador</div>
          <h2 class="text-xl font-extrabold mt-1">{{ vm().user?.nombre }}</h2>
          <div class="text-sm mt-1">{{ vm().user?.cargo }}</div>
          <div class="text-xs mt-1 font-semibold" style="color:var(--gco-purple)">{{ vm().user?.vp }}</div>
        </div>
      </app-card>
      <app-card *ngFor="let k of vm().kpis" class="p-5" style="display:block">
        <div class="w-10 h-10 rounded-full grid place-items-center mb-3" style="background:var(--gco-blue-soft);color:var(--gco-blue)"><app-icon [name]="k.icon" [size]="20"></app-icon></div>
        <div class="text-xs font-semibold" style="color:var(--gco-text-2)">{{ k.l }}</div>
        <div class="text-3xl font-extrabold mt-1">{{ k.v }}</div>
        <div class="text-[11px] mt-2" style="color:var(--gco-text-3)">{{ k.h }}</div>
      </app-card>
    </div>

    <div class="grid xl:grid-cols-[1fr_1.45fr_1.45fr] gap-4 mb-4">
      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">Salud del periodo</h3>
        <div class="mt-6 flex justify-center">
          <div class="relative w-44 h-64 rounded-[48%_48%_38%_38%/15%_15%_20%_20%] border-4 overflow-hidden" style="border-color:#cbd5e1;background:linear-gradient(#fff,#f8fafc)">
            <div class="absolute inset-x-0 bottom-0" [style.height.%]="vm().occ" [style.background]="vm().waveBg"></div>
            <div class="absolute inset-0 grid place-items-center"><div class="bg-white/90 rounded-2xl px-4 py-3 text-center shadow-sm"><div class="text-3xl font-extrabold">{{ vm().occ }}%</div><div class="text-xs">ocupación proyectada</div></div></div>
          </div>
        </div>
        <div class="mt-5 rounded-xl border p-4" [style.background]="vm().st.bg" [style.borderColor]="vm().st.border" [style.color]="vm().st.text"><b>{{ vm().status.label }}</b><p class="text-sm mt-1">{{ vm().status.message }}</p></div>
      </app-card>

      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">Proyectado vs. consumido por mes</h3>
        <p class="text-xs mt-1" style="color:var(--gco-text-3)">Los meses anteriores muestran el cierre real; el mes actual, el avance a la fecha; y los meses futuros, la proyección.</p>
        <svg viewBox="0 0 100 100" class="w-full h-72 mt-4" preserveAspectRatio="xMidYMid meet" style="overflow:visible">
          <line *ngFor="let y of grid" x1="5" x2="97" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb" stroke-width=".7"/>
          <polyline [attr.points]="vm().projectedPoints" fill="none" stroke="#1d4ed8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline [attr.points]="vm().executedPoints" fill="none" stroke="#16a34a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <g *ngFor="let p of vm().points" (mouseenter)="hoverMonth.set(p.month)" (mouseleave)="hoverMonth.set(null)" (click)="selectedMonth.set(p.month)" style="cursor:pointer">
            <circle [attr.cx]="p.cx" [attr.cy]="p.pcy" r="2" fill="#2563eb"/>
            <circle [attr.cx]="p.cx" [attr.cy]="p.ecy" r="2" fill="#16a34a"/>
            <circle *ngIf="selectedMonth()===p.month" [attr.cx]="p.cx" cy="84" r="3.4" fill="none" stroke="#0f2747" stroke-width=".8"/>
            <text [attr.x]="p.cx" y="95" text-anchor="middle" font-size="3.5" [attr.fill]="selectedMonth()===p.month ? '#0f2747' : '#64748b'" font-weight="700">{{ p.label }}</text>
          </g>
        </svg>
        <div class="flex gap-4 text-xs"><span class="inline-flex gap-2 items-center"><i class="w-3 h-1 bg-blue-600"></i>Proyectado</span><span class="inline-flex gap-2 items-center"><i class="w-3 h-1 bg-green-600"></i>Consumido</span><span>Haz clic en un mes para ver sus eventos.</span></div>
        <div *ngIf="vm().hovered" class="mt-3 rounded-xl border p-3 text-xs grid grid-cols-2 gap-2" style="background:var(--gco-surface-2)">
          <b class="col-span-2">{{ vm().hovered.label }} {{ selectedYear() }}</b><span>Eventos invitados: <b>{{ vm().hovered.invited }}</b></span><span>Eventos asistidos: <b>{{ vm().hovered.attended }}</b></span><span>Horas proyectadas: <b>{{ vm().hovered.projected.toFixed(1) }} h</b></span><span>Horas consumidas: <b>{{ vm().hovered.executed.toFixed(1) }} h</b></span><span class="col-span-2">Tipos: <b>{{ vm().hovered.types || 'Sin información' }}</b></span>
        </div>
      </app-card>

      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">¿En qué uso mi capacidad?</h3>
        <div class="grid md:grid-cols-[230px_1fr] items-center gap-7 mt-5">
          <div class="relative w-56 h-56 mx-auto rounded-full shadow-inner" [style.background]="vm().donut"><div class="absolute inset-12 rounded-full bg-white grid place-items-center text-center shadow-sm"><div><b class="text-3xl">{{ vm().annualProjected.toFixed(1) }} h</b><div class="text-xs mt-1">proyectadas</div></div></div></div>
          <div class="space-y-3"><div *ngFor="let t of vm().typeEntries; let i = index" class="flex items-center gap-2 text-sm"><span class="w-3 h-3 rounded-full" [style.background]="palette[i % palette.length]"></span><span class="flex-1">{{ t[0] }}</span><b>{{ t[1].toFixed(1) }} h</b></div></div>
        </div>
      </app-card>
    </div>

    <div class="grid lg:grid-cols-[1.5fr_1fr] gap-4">
      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">Eventos de {{ vm().selectedMonthLabel }} {{ selectedYear() }}</h3>
        <p class="text-xs mt-1" style="color:var(--gco-text-3)">Selecciona un mes en la gráfica para consultar el detalle de participación y ejecución.</p>
        <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th *ngFor="let h of detailHeaders" class="text-left p-3">{{ h }}</th></tr></thead>
          <tbody><tr *ngFor="let x of vm().selectedEventRows" class="border-t"><td class="p-3 font-bold">{{ x.name }}</td><td class="p-3"><app-chip [tone]="x.attended ? 'green' : 'red'">{{ x.attended ? 'Sí asistió' : 'No asistió' }}</app-chip></td><td class="p-3">{{ x.projected.toFixed(1) }} h</td><td class="p-3">{{ x.executed.toFixed(1) }} h</td><td class="p-3">{{ x.type }}</td><td class="p-3">{{ x.date }}<div class="text-[11px]" style="color:var(--gco-text-3)">{{ x.time }}</div></td></tr></tbody>
        </table><div *ngIf="!vm().selectedEventRows.length" class="py-8 text-center text-sm" style="color:var(--gco-text-3)">No hay eventos asociados a tu capacidad en este mes.</div></div>
      </app-card>
      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">Próximas actividades</h3>
        <div class="mt-4 space-y-3">
          <div *ngFor="let u of vm().upcoming" class="rounded-xl border p-3"><b class="text-sm">{{ u.ev?.nombre }}</b><div class="text-xs mt-1">{{ u.ev?.fecha }} · {{ u.hours.toFixed(1) }} h</div><div class="mt-2"><app-chip [tone]="u.tone">{{ u.label }}</app-chip></div></div>
          <p *ngIf="!vm().upcoming.length" class="text-sm">No tienes próximas actividades.</p>
        </div>
        <div class="rounded-xl p-3 mt-5 text-xs" style="background:var(--gco-surface-2)"><b>Resumen anual:</b> {{ vm().annualProjected.toFixed(1) }} h proyectadas, {{ vm().annualExecuted.toFixed(1) }} h consumidas y {{ vm().annualCmp }}% de cumplimiento.</div>
      </app-card>
    </div>`,
})
export class PersonalCapacityDashboardComponent {
  help = signal(false)
  closeHelp = () => this.help.set(false)
  grid = [20, 40, 60, 80]
  palette = palette
  detailHeaders = ['Evento', 'Asistencia', 'Horas proyectadas', 'Horas consumidas', 'Tipo de formación', 'Fecha y hora']
  selectedYear = signal(2026)
  selectedMonth = signal('08')
  hoverMonth = signal<string | null>(null)
  yearOptions = [2025, 2026, 2027]
  private stMap: Record<string, any> = { green: { bg: '#effaf0', border: '#b9e5bc', text: '#15803d' }, amber: { bg: '#fff9e8', border: '#f5d88a', text: '#a16207' }, orange: { bg: '#fff4e8', border: '#fdba74', text: '#c2410c' }, red: { bg: '#fff1f2', border: '#fecdd3', text: '#be123c' } }
  constructor(public store: GcoStore) {}

  vm = computed(() => {
    const s = this.store.state()
    const user = USERS[s.session.userId]
    const own = s.enrollments.filter((e: any) => e.userId === s.session.userId)
    const currentPeriod = s.session.periodo
    const currentMonth = PERIOD_MONTH[currentPeriod.split(' ')[0]] || '08'
    const year = this.selectedYear()
    const annualTarget = s.capacityPolicies.find((x:any) => x.ano === year)?.horasAnualesPorColaborador || 240
    const monthlyTarget = annualTarget / 12
    const actualByMonth: Record<string, { projected: number; executed: number; categories: Record<string, number> }> = Object.fromEntries(MONTH_META.map(([m]) => [m, { projected: 0, executed: 0, categories: {} }]))
    const historical = PERSONAL_HISTORY[s.session.userId] || PERSONAL_HISTORY['daniel']
    for (const [m, rows] of Object.entries(historical)) for (const row of rows) { actualByMonth[m].projected += row.projected; actualByMonth[m].executed += row.executed; actualByMonth[m].categories[row.category] = (actualByMonth[m].categories[row.category] || 0) + row.projected }
    for (const en of own) {
      const ev = s.events.find((x: any) => x.id === en.eventId); if (!ev?.fecha) continue
      const m = ev.fecha.slice(5, 7); if (!actualByMonth[m]) continue
      const h = Math.max(0, Number(en.capacidadProyectada || 0) - Number(en.capacidadAntes || 0)) || eventHours(ev)
      actualByMonth[m].projected += h
      const label = ev.tipo ? ACT[ev.tipo as ActivityType][0] : 'Otros'
      actualByMonth[m].categories[label] = (actualByMonth[m].categories[label] || 0) + h
      const at = s.attendance.find((a: any) => a.eventId === en.eventId && a.userId === en.userId)
      if (at && ['asistio', 'parcial'].includes(at.estado)) actualByMonth[m].executed += Number(at.minutosAsistidos || 0) / 60
    }
    const series = MONTH_META.map(([month, label]) => ({ month, label, ...actualByMonth[month] }))
    const annualProjected = series.reduce((a, x) => a + x.projected, 0)
    const annualExecuted = series.reduce((a, x) => a + x.executed, 0)
    const month = actualByMonth[currentMonth]
    const monthCommitted = month.projected
    const monthExecuted = month.executed
    const monthlyAvailable = Math.max(0, monthlyTarget - monthCommitted)
    const annualAvailable = Math.max(0, annualTarget - annualProjected)
    const status = statusFor(monthCommitted, monthlyTarget)
    const categoryTotals = series.reduce((acc: Record<string, number>, x) => { Object.entries(x.categories).forEach(([k, v]) => acc[k] = (acc[k] || 0) + (v as number)); return acc }, {})
    const typeEntries = Object.entries(categoryTotals).sort((a, b) => (b[1] as number) - (a[1] as number)) as [string, number][]
    const typeTotal = typeEntries.reduce((a, [, v]) => a + v, 0) || 1
    let cursor = 0
    const donutParts = typeEntries.map(([, v], i) => { const f = cursor; cursor += v / typeTotal * 100; return `${palette[i % palette.length]} ${f}% ${cursor}%` }).join(', ')
    const donut = donutParts ? `conic-gradient(${donutParts})` : '#e5e7eb'
    const maxSeries = Math.max(monthlyTarget, ...series.flatMap((x) => [x.projected, x.executed]), 1)
    const projectedPoints = series.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.projected / maxSeries) * 64}`).join(' ')
    const executedPoints = series.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.executed / maxSeries) * 64}`).join(' ')
    const points = series.map((x, i) => ({ month:x.month, label: x.label, cx: 7 + i * (88 / 11), pcy: 82 - (x.projected / maxSeries) * 64, ecy: 82 - (x.executed / maxSeries) * 64 }))
    const eventRows = own.map((en:any) => {
      const ev:any = s.events.find((x:any)=>x.id===en.eventId)
      if (!ev?.fecha || Number(ev.fecha.slice(0,4)) !== year) return null
      const at:any = s.attendance.find((a:any)=>a.eventId===en.eventId && a.userId===en.userId)
      const session:any = ev.sesiones?.[0] || {}
      const projected = Math.max(0, Number(en.capacidadProyectada||0)-Number(en.capacidadAntes||0)) || eventHours(ev)
      const executed = at && ['asistio','parcial','Asistió'].includes(at.estado) ? Number(at.minutosAsistidos||at.minutosReales||0)/60 || Number(at.horasEjecutadas||0) : 0
      return { month:ev.fecha.slice(5,7), name:ev.nombre, attended:executed>0 || at?.estado==='asistio' || at?.estado==='Asistió', projected, executed, type:ev.tipo ? ACT[ev.tipo as ActivityType][0] : 'Otros', date:ev.fecha, time:`${session.horaInicio||session.ini||ev.model?.horaInicio||'Hora pendiente'} - ${session.horaFin||session.fin||ev.model?.horaFin||'Hora pendiente'}` }
    }).filter(Boolean) as any[]
    const selectedMonthKey=this.selectedMonth()
    const selectedEventRows=eventRows.filter((x:any)=>x.month===selectedMonthKey)
    const selectedMonthLabel=MONTH_META.find(([m])=>m===selectedMonthKey)?.[1] || selectedMonthKey
    const hoverKey=this.hoverMonth()
    const hovered=hoverKey ? (()=>{const base=series.find(x=>x.month===hoverKey)!;const rows=eventRows.filter((x:any)=>x.month===hoverKey);return {...base,invited:rows.length,attended:rows.filter((x:any)=>x.attended).length,types:Array.from(new Set(rows.map((x:any)=>x.type))).join(', ')}})() : null
    const upcoming = own.map((en: any) => ({ en, ev: s.events.find((x: any) => x.id === en.eventId) })).filter((x: any) => x.ev?.fecha >= `2026-${currentMonth}-01`).sort((a: any, b: any) => a.ev.fecha.localeCompare(b.ev.fecha)).slice(0, 5)
      .map((u: any) => ({ ...u, hours: eventHours(u.ev), tone: u.en.estadoCupo === 'aprobado' ? 'green' : 'blue', label: u.en.estadoCupo === 'aprobado' ? 'Cupo confirmado' : 'Inscrito / invitado' }))
    const occ = Math.min(100, pct(monthCommitted, monthlyTarget))
    const rawOcc = pct(monthCommitted, monthlyTarget)
    const waveBg = rawOcc < 70 ? 'linear-gradient(#a7e36f,#4caf50)' : rawOcc < 90 ? 'linear-gradient(#fde68a,#f59e0b)' : 'linear-gradient(#fdba74,#ef4444)'
    const detailRows = series.filter((x) => x.projected > 0 || x.executed > 0).map((x) => ({ label: x.label, projected: x.projected, executed: x.executed, cmp: pct(x.executed, x.projected), tone: pct(x.executed, x.projected) >= 85 ? 'green' : pct(x.executed, x.projected) >= 60 ? 'amber' : 'red', reading: x.month < currentMonth ? 'Cierre del mes' : x.month === currentMonth ? 'Avance a la fecha' : 'Proyección futura' }))
    const kpis = [
      { icon: 'target', l: 'Objetivo anual', v: `${annualTarget} h`, h: 'Capacidad anual vigente' },
      { icon: 'circle-check-big', l: 'Consumidas del objetivo anual', v: `${annualExecuted.toFixed(1)} h`, h: `${pct(annualExecuted, annualTarget)}% de ${annualTarget} h anuales` },
      { icon: 'calendar-days', l: 'Proyectadas este mes', v: `${monthCommitted.toFixed(1)} h`, h: `${pct(monthCommitted, monthlyTarget)}% de ${monthlyTarget} h` },
      { icon: 'clock-3', l: 'Consumidas este mes', v: `${monthExecuted.toFixed(1)} h`, h: `${pct(monthExecuted, monthCommitted)}% de lo proyectado` },
      { icon: 'hourglass', l: 'Disponibles este mes', v: `${monthlyAvailable.toFixed(1)} h`, h: `${annualAvailable.toFixed(1)} h disponibles en el año` },
    ]
    return { user, occ, waveBg, status, st: this.stMap[status.tone], annualProjected, annualExecuted, annualCmp: pct(annualExecuted, annualProjected), donut, typeEntries, projectedPoints, executedPoints, points, upcoming, detailRows, kpis, selectedEventRows, selectedMonthLabel, hovered }
  })
}

/* =========================================================================
   Radiografía del equipo promotor
   ========================================================================= */
@Component({
  selector: 'app-promoter-capacity',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, ChipComponent, IconComponent, KpiComponent, CalcHelpComponent],
  template: `
    <app-page-header title="Radiografía del equipo promotor" [sub]="vm().sub">
      <div right class="flex flex-wrap items-end gap-3">
        <label class="block"><span class="block text-[11px] font-bold mb-1" style="color:var(--gco-text-3)">Año</span><select [value]="selectedYear()" (change)="selectedYear.set(+$any($event.target).value)" [style]="inputStyle"><option *ngFor="let y of yearOptions" [value]="y">{{ y }}</option></select></label>
        <label class="block min-w-[260px]"><span class="block text-[11px] font-bold mb-1" style="color:var(--gco-text-3)">Área promotora</span><select [value]="selectedArea()" (change)="selectedArea.set($any($event.target).value)" [style]="inputStyle"><option *ngFor="let a of promoterAreas()" [value]="a">{{ a }}</option></select></label>
        <button (click)="help.set(true)" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold bg-white"><app-icon name="info" [size]="17"></app-icon>¿Cómo se calcula?</button>
      </div>
    </app-page-header>
    <app-calc-help [open]="help()" [closedFn]="closeHelp" mode="promoter"></app-calc-help>

    <div class="grid xl:grid-cols-[1.25fr_repeat(4,1fr)] gap-3 mb-4">
      <app-card class="p-5 flex gap-4 items-center" style="display:flex"><div class="w-20 h-20 rounded-full grid place-items-center" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="users" [size]="34"></app-icon></div><div><div class="text-xs uppercase" style="color:var(--gco-text-3)">Equipo promotor</div><h2 class="text-xl font-extrabold mt-1">{{ vm().area }}</h2><div class="text-sm mt-1">Responsable: {{ vm().user?.nombre }}</div></div></app-card>
      <app-card *ngFor="let k of vm().capacityKpis" class="p-5" style="display:block"><div class="w-10 h-10 rounded-full grid place-items-center mb-3" style="background:var(--gco-blue-soft);color:var(--gco-blue)"><app-icon [name]="k.icon" [size]="20"></app-icon></div><div class="text-xs font-semibold">{{ k.l }}</div><div class="text-3xl font-extrabold mt-1">{{ k.v }}</div><div class="text-[11px] mt-2" style="color:var(--gco-text-3)">{{ k.h }}</div></app-card>
    </div>


    <div class="grid xl:grid-cols-[1.7fr_.8fr] gap-4 mb-4">
      <app-card class="p-6" style="display:block">
        <div class="flex flex-col md:flex-row md:items-start justify-between gap-3"><div><h3 class="font-extrabold text-lg">Tendencia mensual de eventos y participación</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Selecciona un mes para consultar los eventos creados, las personas invitadas, las asistentes y la utilización de cupos.</p></div><app-chip tone="blue">{{ vm().selected.label }} {{ selectedYear() }}</app-chip></div>
        <svg viewBox="0 0 100 64" class="w-full h-72 mt-4" preserveAspectRatio="xMidYMid meet" style="overflow:visible">
          <line *ngFor="let y of grid" x1="6" x2="97" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb" stroke-width=".65"/>
          <polyline [attr.points]="vm().invitedPoints" fill="none" stroke="#2563eb" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline [attr.points]="vm().attendeePoints" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <g *ngFor="let p of vm().chartPoints" (click)="selectMonth(p.month)" (mouseenter)="hoveredMonth.set(p.month)" (mouseleave)="hoveredMonth.set(null)" style="cursor:pointer">
            <circle [attr.cx]="p.cx" [attr.cy]="p.iy" r="2" fill="#2563eb"/><circle [attr.cx]="p.cx" [attr.cy]="p.ay" r="2" fill="#16a34a"/>
            <circle *ngIf="selectedMonth()===p.month" [attr.cx]="p.cx" cy="31" r="4" fill="none" stroke="#0f2747" stroke-width=".8"/>
            <text [attr.x]="p.cx" y="61" text-anchor="middle" font-size="3.8" [attr.fill]="selectedMonth()===p.month ? '#0f2747' : '#64748b'" font-weight="700">{{ p.label }}</text>
          </g>
        </svg>
        <div *ngIf="vm().hovered" class="rounded-xl border p-3 text-xs grid grid-cols-2 gap-2 mb-3" style="background:white;box-shadow:var(--gco-sh-pop)">
          <b class="col-span-2">{{ vm().hovered.label }} {{ selectedYear() }}</b>
          <span>Eventos proyectados: <b>{{ vm().hovered.events.length }}</b></span>
          <span>Eventos realizados: <b>{{ vm().hovered.executedEvents }}</b></span>
          <span>Personas invitadas: <b>{{ vm().hovered.invited }}</b></span>
          <span>Personas asistentes: <b>{{ vm().hovered.attendees }}</b></span>
          <span class="col-span-2">Porcentaje de asistencia: <b>{{ vm().hovered.attendancePct }}%</b></span>
        </div>
        <div class="flex flex-wrap gap-5 text-xs"><span class="inline-flex items-center gap-2"><i class="w-4 h-1 rounded bg-blue-600"></i>Invitados</span><span class="inline-flex items-center gap-2"><i class="w-4 h-1 rounded bg-green-600"></i>Asistentes</span><span>Haz clic sobre un mes para ver el detalle.</span></div>
      </app-card>

      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Lectura de {{ vm().selected.label }}</h3><div class="grid grid-cols-2 gap-3 mt-4"><app-kpi label="Eventos creados" [value]="''+vm().selected.events.length"></app-kpi><app-kpi label="Participación" [value]="vm().selected.attendancePct+'%'"></app-kpi><app-kpi label="Invitados" [value]="''+vm().selected.invited"></app-kpi><app-kpi label="Asistentes" [value]="''+vm().selected.attendees"></app-kpi></div><div class="rounded-xl p-3 mt-4 text-xs" [style.background]="vm().selected.attendancePct >= 80 ? 'var(--gco-green-soft)' : 'var(--gco-amber-soft)'">{{ vm().selected.reading }}</div></app-card>
    </div>




    <app-card class="p-5 mb-4" style="display:block">
      <div><h3 class="font-extrabold text-lg">Resultado de los eventos de {{ vm().selected.label }}</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Haz clic en un evento para filtrar el detalle de colaboradores de la tabla inferior.</p></div>
      <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th *ngFor="let h of eventHeaders" class="p-3 text-left">{{ h }}</th></tr></thead><tbody><tr *ngFor="let e of vm().selected.eventRows" class="border-t cursor-pointer" [style.background]="selectedComplianceEvent()===e.id ? 'var(--gco-blue-soft)' : 'transparent'" (click)="selectComplianceEvent(e.id)"><td class="p-3"><b>{{ e.name }}</b><div class="text-[11px]" style="color:var(--gco-text-3)">{{ e.status }}</div></td><td class="p-3">{{ e.invited }}</td><td class="p-3">{{ e.attendees }}</td><td class="p-3"><b>{{ e.attendancePct }}%</b></td><td class="p-3">{{ e.capacity }}</td><td class="p-3 font-semibold" [style.color]="e.capacityTone">{{ e.capacityReading }}</td></tr></tbody></table><div *ngIf="!vm().selected.eventRows.length" class="py-8 text-center text-sm" style="color:var(--gco-text-3)">No hay eventos del área en este mes.</div></div>
    </app-card>

    <app-card class="p-5" style="display:block;border:2px solid #16a34a">
      <div class="flex flex-col gap-4">
        <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div><h3 class="font-extrabold text-lg">Avance de cumplimiento de programas</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">El mes se sincroniza con la gráfica. Al seleccionar un evento en la tabla superior, este detalle se filtra automáticamente.</p></div>
          <button class="px-4 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--gco-green)" (click)="exportComplianceExcel()">Descargar Excel consolidado</button>
        </div>
        <div class="grid sm:grid-cols-2 xl:grid-cols-5 gap-2 w-full">
          <select class="in" [value]="compliancePerson()" (change)="compliancePerson.set($any($event.target).value)"><option value="todas">Todas las personas</option><option *ngFor="let x of vm().compliancePeople" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="complianceOrgArea()" (change)="complianceOrgArea.set($any($event.target).value)"><option value="todas">Todas las áreas</option><option *ngFor="let x of vm().complianceAreas" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="complianceRole()" (change)="complianceRole.set($any($event.target).value)"><option value="todos">Todos los cargos</option><option *ngFor="let x of vm().complianceRoles" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="complianceProgram()" (change)="complianceProgram.set($any($event.target).value)"><option value="todos">Todos los programas</option><option *ngFor="let x of vm().compliancePrograms" [value]="x">{{ x }}</option></select>
          <button *ngIf="selectedComplianceEvent()!=='todos'" class="in text-left font-semibold" (click)="selectedComplianceEvent.set('todos')">Quitar filtro de evento</button>
        </div>
      </div>
      <div class="mt-3 text-xs font-semibold" style="color:var(--gco-text-2)">Mes aplicado: {{ vm().selected.label }} {{ selectedYear() }} <span *ngIf="vm().selectedComplianceEventName">· Evento: {{ vm().selectedComplianceEventName }}</span></div>
      <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left">Persona</th><th class="p-3 text-left">Área</th><th class="p-3 text-left">Cargo</th><th class="p-3 text-left">Programa</th><th class="p-3 text-left">Fecha del evento</th><th class="p-3 text-left">Horas proyectadas</th><th class="p-3 text-left">Horas consumidas</th><th class="p-3 text-left">Cumplimiento</th></tr></thead><tbody><tr *ngFor="let r of vm().visibleComplianceRows" class="border-t"><td class="p-3 font-bold">{{ r.person }}</td><td class="p-3">{{ r.area }}</td><td class="p-3">{{ r.role }}</td><td class="p-3">{{ r.program }}</td><td class="p-3">{{ r.eventDate }}</td><td class="p-3">{{ r.projected.toFixed(1) }} h</td><td class="p-3">{{ r.consumed.toFixed(1) }} h</td><td class="p-3"><b>{{ r.compliancePct }}%</b></td></tr></tbody></table><div *ngIf="!vm().complianceRows.length" class="py-8 text-center text-sm" style="color:var(--gco-text-3)">No hay colaboradores para el mes, evento o filtros seleccionados.</div></div>
      <div *ngIf="vm().complianceRows.length > 8" class="flex justify-center mt-4">
        <button class="px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllCompliance.set(!showAllCompliance())">{{ showAllCompliance() ? 'Ver menos' : 'Ver más (' + (vm().complianceRows.length - 8) + ')' }}</button>
      </div>
    </app-card>

    <app-card class="p-5 mt-4" style="display:block">
      <div class="flex flex-col gap-4">
        <div>
          <h3 class="font-extrabold text-lg">Top de personas invitadas y asistentes</h3>
          <p class="text-xs mt-1" style="color:var(--gco-text-3)">Identifica a las personas que más invita el Área Promotora y a quienes registran mayor asistencia. El resultado se sincroniza con el mes seleccionado en la gráfica.</p>
        </div>
        <div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
          <select class="in" [value]="rankingVp()" (change)="rankingVp.set($any($event.target).value)"><option value="todas">Todas las VP</option><option *ngFor="let x of vm().rankingVps" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="rankingArea()" (change)="rankingArea.set($any($event.target).value)"><option value="todas">Todas las áreas</option><option *ngFor="let x of vm().rankingAreas" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="rankingRole()" (change)="rankingRole.set($any($event.target).value)"><option value="todos">Todos los cargos</option><option *ngFor="let x of vm().rankingRoles" [value]="x">{{ x }}</option></select>
          <select class="in" [value]="rankingPerson()" (change)="rankingPerson.set($any($event.target).value)"><option value="todas">Todas las personas</option><option *ngFor="let x of vm().rankingPeople" [value]="x">{{ x }}</option></select>
        </div>
        <div class="grid xl:grid-cols-2 gap-5">
          <div>
            <h4 class="font-bold mb-3">Personas más invitadas</h4>
            <div *ngFor="let r of vm().visibleTopInvited; let i=index" class="mb-4">
              <div class="flex items-center gap-3 text-sm"><span class="w-7 h-7 rounded-lg grid place-items-center text-white text-xs font-bold bg-blue-600">{{ i+1 }}</span><span class="flex-1 font-semibold">{{ r.person }}</span><b>{{ r.invited }} invitación(es)</b></div>
              <div class="ml-10 mt-2 h-3 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full bg-blue-500" [style.width.%]="r.invitedWidth"></div></div>
              <div class="ml-10 mt-1 text-[10px]" style="color:var(--gco-text-3)">{{ r.vp }} · {{ r.area }} · {{ r.role }}</div>
            </div>
            <div *ngIf="!vm().topInvited.length" class="py-6 text-center text-sm" style="color:var(--gco-text-3)">No hay invitaciones para los filtros seleccionados.</div>
            <div *ngIf="vm().topInvited.length > 5" class="flex justify-center mt-2"><button class="px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllInvited.set(!showAllInvited())">{{ showAllInvited() ? 'Ver menos' : 'Ver más (' + (vm().topInvited.length - 5) + ')' }}</button></div>
          </div>
          <div>
            <h4 class="font-bold mb-3">Personas con mayor asistencia</h4>
            <div *ngFor="let r of vm().visibleTopAttended; let i=index" class="mb-4">
              <div class="flex items-center gap-3 text-sm"><span class="w-7 h-7 rounded-lg grid place-items-center text-white text-xs font-bold bg-green-600">{{ i+1 }}</span><span class="flex-1 font-semibold">{{ r.person }}</span><b>{{ r.attended }} asistencia(s)</b></div>
              <div class="ml-10 mt-2 h-3 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full bg-green-500" [style.width.%]="r.attendedWidth"></div></div>
              <div class="ml-10 mt-1 text-[10px]" style="color:var(--gco-text-3)">{{ r.vp }} · {{ r.area }} · {{ r.role }}</div>
            </div>
            <div *ngIf="!vm().topAttended.length" class="py-6 text-center text-sm" style="color:var(--gco-text-3)">No hay asistencias para los filtros seleccionados.</div>
            <div *ngIf="vm().topAttended.length > 5" class="flex justify-center mt-2"><button class="px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllAttended.set(!showAllAttended())">{{ showAllAttended() ? 'Ver menos' : 'Ver más (' + (vm().topAttended.length - 5) + ')' }}</button></div>
          </div>
        </div>
      </div>
    </app-card>`,
})
export class PromoterCapacityDashboardComponent {
  readonly inputStyle = inputStyle
  compliancePerson = signal('todas')
  complianceOrgArea = signal('todas')
  complianceRole = signal('todos')
  complianceProgram = signal('todos')
  rankingVp = signal('todas')
  rankingArea = signal('todas')
  rankingRole = signal('todos')
  rankingPerson = signal('todas')
  showAllCompliance = signal(false)
  showAllInvited = signal(false)
  showAllAttended = signal(false)
  selectedComplianceEvent = signal('todos')
  selectedArea = signal('')
  selectedMonth = signal(PERIOD_MONTH['Agosto'] || '08')
  hoveredMonth = signal<string|null>(null)
  selectedYear = signal(2026)
  yearOptions = [2025, 2026, 2027]
  help = signal(false)
  closeHelp = () => this.help.set(false)
  grid = [12, 25, 38, 51]
  eventHeaders = ['Evento', 'Invitados', 'Asistentes', '% participación', 'Cupos', 'Lectura de ocupación']
  selectMonth(month: string) { this.selectedMonth.set(month); this.selectedComplianceEvent.set('todos') }
  selectComplianceEvent(id: string) { this.selectedComplianceEvent.set(this.selectedComplianceEvent() === id ? 'todos' : id) }
  constructor(public store: GcoStore) { this.selectedArea.set(this.promoterAreas()[0] || 'For+ / Formación') }
  exportComplianceExcel() {
    const rows=this.vm().complianceData
    const headers=['Persona','Área','Cargo','Programa','Evento','Fecha del evento','Horas proyectadas','Horas consumidas','Cumplimiento','Invitado','Participó']
    const body=rows.map((r:any)=>[r.person,r.area,r.role,r.program,r.eventName,r.eventDate,r.projected.toFixed(1),r.consumed.toFixed(1),`${r.compliancePct}%`,'Sí',r.attended?'Sí':'No'])
    const esc=(v:any)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    const html=`<html><head><meta charset="utf-8"></head><body><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map((r:any[])=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([html],{type:'application/vnd.ms-excel;charset=utf-8'})); a.download=`radiografia-area-promotora-${this.selectedYear()}.xls`; a.click(); URL.revokeObjectURL(a.href)
  }
  promoterAreas = computed(() => { const s=this.store.state(); const user=USERS[s.session.userId]; const approved=s.accessRequests.filter((r:any)=>r.solicitante===user?.nombre&&r.estado==='aprobada').map((r:any)=>r.comunidad); const eventAreas=s.events.map((e:any)=>e.areaPromotora||e.area).filter(Boolean); return Array.from(new Set([user?.area,...approved,...eventAreas,'Bienestar','Makers / Nexus'].filter(Boolean))) as string[] })
  vm = computed(() => {
    const s=this.store.state(), user=USERS[s.session.userId]
    const area=this.selectedArea() || this.promoterAreas()[0] || user?.area || 'For+ / Formación'
    const year=this.selectedYear()
    const ownEvents=s.events.filter((e:any)=> (e.area===area || e.areaPromotora===area || (e.model as any)?.areasPromotoras?.includes?.(area)) && (!e.fecha || Number(e.fecha.slice(0,4))===year))
    const annualGoal=s.promoterAreaCapacities.find((x:any)=>x.area===area&&x.ano===year)?.horasProyectadasAnuales || 0
    const monthlyGoal=annualGoal/12
    const months=MONTH_META.map(([month,label])=>{
      const events=ownEvents.filter((e:any)=>(e.fecha?.slice(5,7)||PERIOD_MONTH[(e.periodo||'').split(' ')[0]])===month)
      const eventRows=events.map((e:any)=>{ const enrollmentCount=s.enrollments.filter((x:any)=>x.eventId===e.id&&x.estadoInscripcion!=='cancelado').length; const invited=Number(e.publicoObjetivo || e.cupos || enrollmentCount || 0); const attendees=s.attendance.filter((a:any)=>a.eventId===e.id&&['asistio','parcial','Asistió'].includes(a.estado)).length; const cupos=Number(e.cupos||0); const diff=cupos?attendees-cupos:0; return {id:e.id,name:e.nombre,status:ES[e.estado as EventStatus]?.[0] || e.estado,invited,attendees,attendancePct:pct(attendees,invited),capacity:cupos||'Sin límite',capacityReading:!cupos?'Evento sin límite de cupos':diff===0?'Ocupación exacta':diff>0?`${diff} por encima del cupo`:`${Math.abs(diff)} cupos sin utilizar`,capacityTone:!cupos?'var(--gco-text-2)':diff>0?'var(--gco-red)':diff<0?'var(--gco-amber)':'var(--gco-green-dark)'} })
      const invited=eventRows.reduce((a:number,x:any)=>a+x.invited,0), attendees=eventRows.reduce((a:number,x:any)=>a+x.attendees,0), attendancePct=pct(attendees,invited)
      const projected=events.reduce((a:number,e:any)=>a+eventHours(e),0)
      const executed=events.filter((e:any)=>s.attendance.some((a:any)=>a.eventId===e.id)||e.estado==='cerrado'||e.cierre).reduce((a:number,e:any)=>a+eventHours(e),0)
      const executedEvents=events.filter((e:any)=>s.attendance.some((a:any)=>a.eventId===e.id)||e.estado==='cerrado'||e.cierre).length
      return {month,label,events,eventRows,invited,attendees,attendancePct,projected,executed,executedEvents,reading:invited?`${attendees} de ${invited} personas asistieron. ${attendancePct>=80?'La convocatoria tuvo una respuesta saludable.':'Hay oportunidad de mejorar confirmación, recordatorios o pertinencia de la convocatoria.'}`:'Aún no hay personas invitadas registradas para este mes.'}
    })
    const max=Math.max(...months.flatMap((m:any)=>[m.invited,m.attendees]),1)
    const chartPoints=months.map((m:any,i:number)=>({month:m.month,label:m.label,cx:7+i*(88/11),iy:54-(m.invited/max)*42,ay:54-(m.attendees/max)*42}))
    const invitedPoints=chartPoints.map((p:any)=>`${p.cx},${p.iy}`).join(' '), attendeePoints=chartPoints.map((p:any)=>`${p.cx},${p.ay}`).join(' ')
    const selected=months.find((m:any)=>m.month===this.selectedMonth()) || months[7] || months[0]
    const hovered=months.find((m:any)=>m.month===this.hoveredMonth()) || null
    const annualProjected=months.reduce((a:number,m:any)=>a+m.projected,0), annualExecuted=months.reduce((a:number,m:any)=>a+m.executed,0)
    const allInvited=months.reduce((a:number,m:any)=>a+m.invited,0), allAttendees=months.reduce((a:number,m:any)=>a+m.attendees,0)
    const complianceData=s.enrollments.flatMap((en:any)=>{
      const ev:any=s.events.find((x:any)=>x.id===en.eventId); const person:any=USERS[en.userId];
      if(!ev || !(ev.area===area || ev.areaPromotora===area || (ev.model as any)?.areasPromotoras?.includes?.(area)) || Number((ev.fecha||`${year}`).slice(0,4))!==year) return [];
      const eventMonth=(ev.fecha?.slice(5,7)||PERIOD_MONTH[(ev.periodo||'').split(' ')[0]]||'');
      const projected=eventHours(ev);
      const personAttendance=s.attendance.filter((a:any)=>a.eventId===ev.id&&a.userId===en.userId&&['asistio','Asistió','parcial','confirmada','confirmado'].includes(a.estado));
      const consumed=personAttendance.reduce((n:number,a:any)=>n+(Number(a.minutosAsistidos||0)>0?Number(a.minutosAsistidos)/60:Number(a.horasEjecutadas||0)>0?Number(a.horasEjecutadas):projected),0);
      return [{eventId:ev.id,eventMonth,person:person?.nombre||en.userId,vp:person?.vp||'Sin VP',area:person?.area||'Sin área',role:person?.cargo||'Sin cargo',program:String((ev.model as any)?.programa||ev.nombre),eventName:ev.nombre,eventDate:String(ev.fecha||ev.periodo||'Por definir'),projected,consumed:Math.min(projected,consumed),compliancePct:pct(Math.min(projected,consumed),projected),attended:personAttendance.length>0}];
    });
    const compliancePeople=Array.from(new Set(complianceData.map((x:any)=>x.person))).sort(); const complianceAreas=Array.from(new Set(complianceData.map((x:any)=>x.area))).sort(); const complianceRoles=Array.from(new Set(complianceData.map((x:any)=>x.role))).sort(); const compliancePrograms=Array.from(new Set(complianceData.map((x:any)=>x.program))).sort();
    const complianceRows=complianceData.filter((x:any)=>x.eventMonth===this.selectedMonth()&&(this.selectedComplianceEvent()==='todos'||x.eventId===this.selectedComplianceEvent())&&(this.compliancePerson()==='todas'||x.person===this.compliancePerson())&&(this.complianceOrgArea()==='todas'||x.area===this.complianceOrgArea())&&(this.complianceRole()==='todos'||x.role===this.complianceRole())&&(this.complianceProgram()==='todos'||x.program===this.complianceProgram()));
    const selectedComplianceEventName=this.selectedComplianceEvent()==='todos'?'':(ownEvents.find((e:any)=>e.id===this.selectedComplianceEvent())?.nombre||'');
    const rankingVps=Array.from(new Set(complianceData.map((x:any)=>x.vp))).sort();
    const rankingAreas=Array.from(new Set(complianceData.map((x:any)=>x.area))).sort();
    const rankingRoles=Array.from(new Set(complianceData.map((x:any)=>x.role))).sort();
    const rankingPeople=Array.from(new Set(complianceData.map((x:any)=>x.person))).sort();
    const rankingBase=complianceData.filter((x:any)=>x.eventMonth===this.selectedMonth()&&(this.selectedComplianceEvent()==='todos'||x.eventId===this.selectedComplianceEvent())&&(this.rankingVp()==='todas'||x.vp===this.rankingVp())&&(this.rankingArea()==='todas'||x.area===this.rankingArea())&&(this.rankingRole()==='todos'||x.role===this.rankingRole())&&(this.rankingPerson()==='todas'||x.person===this.rankingPerson()));
    const rankingMap=rankingBase.reduce((acc:any,x:any)=>{const current=acc[x.person]||{person:x.person,vp:x.vp,area:x.area,role:x.role,invited:0,attended:0};current.invited+=1;if(x.attended)current.attended+=1;acc[x.person]=current;return acc;},{});
    const rankingRows=Object.values(rankingMap) as any[];
    const maxInvited=Math.max(1,...rankingRows.map((x:any)=>x.invited));
    const maxAttended=Math.max(1,...rankingRows.map((x:any)=>x.attended));
    const topInvited=rankingRows.filter((x:any)=>x.invited>0).sort((a:any,b:any)=>b.invited-a.invited||a.person.localeCompare(b.person)).map((x:any)=>({...x,invitedWidth:x.invited/maxInvited*100}));
    const topAttended=rankingRows.filter((x:any)=>x.attended>0).sort((a:any,b:any)=>b.attended-a.attended||a.person.localeCompare(b.person)).map((x:any)=>({...x,attendedWidth:x.attended/maxAttended*100}));
    const visibleComplianceRows=this.showAllCompliance()?complianceRows:complianceRows.slice(0,8);
    const visibleTopInvited=this.showAllInvited()?topInvited:topInvited.slice(0,5);
    const visibleTopAttended=this.showAllAttended()?topAttended:topAttended.slice(0,5);
    const capacityKpis=[
      {icon:'target',l:'Objetivo anual',v:`${annualGoal.toFixed(1)} h`,h:'Meta anual definida para el área promotora'},
      {icon:'clock-3',l:'Horas ejecutadas año',v:`${annualExecuted.toFixed(1)} h`,h:`${pct(annualExecuted,annualProjected)}% de las horas programadas`},
      {icon:'calendar-days',l:'Proyectadas este mes',v:`${selected.projected.toFixed(1)} h`,h:`${pct(selected.projected,monthlyGoal)}% de la meta mensual de ${monthlyGoal.toFixed(1)} h`},
      {icon:'circle-check-big',l:'Consumidas a la fecha',v:`${selected.executed.toFixed(1)} h`,h:`${pct(selected.executed,selected.projected)}% de las horas proyectadas del mes`},
    ]
    return {area,user,capacityKpis,months,selected,hovered,chartPoints,invitedPoints,attendeePoints,complianceRows,visibleComplianceRows,compliancePeople,complianceAreas,complianceRoles,compliancePrograms,selectedComplianceEventName,complianceData,rankingVps,rankingAreas,rankingRoles,rankingPeople,topInvited,topAttended,visibleTopInvited,visibleTopAttended,sub:`Análisis de capacidad, convocatoria, asistencia y cupos de los eventos creados por ${area}.`}
  })
}

/* =========================================================================
   Capacidad For+
   ========================================================================= */
@Component({
  selector: 'app-forplus-capacity',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, IconComponent, CalcHelpComponent],
  template: `
    <div class="space-y-5">
      <app-page-header title="Capacidad de For+" sub="Consolida las horas planeadas, ejecutadas y disponibles de las áreas promotoras frente a sus metas anuales."></app-page-header>
      <app-card class="p-4" style="display:block">
        <div class="grid xl:grid-cols-[1.5fr_.55fr_.65fr_1fr] gap-3"><input [style]="inputStyle" placeholder="Buscar evento, promotora, área o ID..." [value]="query()" (input)="query.set($any($event.target).value)"/><select [style]="inputStyle" [value]="year()" (change)="year.set($any($event.target).value)"><option>2026</option><option>2025</option></select><select [style]="inputStyle" [value]="month()" (change)="month.set($any($event.target).value)"><option value="todos">Todos los meses</option><option *ngFor="let m of monthOptions" [value]="m.key">{{m.label}}</option></select><select [style]="inputStyle" [value]="area()" (change)="area.set($any($event.target).value)"><option value="todas">Todas las áreas promotoras</option><option *ngFor="let a of vm().areas" [value]="a">{{a}}</option></select></div>
        <div class="grid lg:grid-cols-[1fr_1fr_auto] gap-3 mt-3"><select [style]="inputStyle" [value]="eventId()" (change)="eventId.set($any($event.target).value)"><option value="todos">Todos los eventos</option><option *ngFor="let e of vm().eventOptions" [value]="e.id">{{e.name}}</option></select><select [style]="inputStyle" [value]="status()" (change)="status.set($any($event.target).value)"><option value="todos">Todos los estados</option><option *ngFor="let s of vm().statuses" [value]="s.key">{{s.label}}</option></select><div class="flex gap-2"><button class="px-4 py-2 rounded-xl border font-semibold" (click)="clear()">Limpiar</button><button class="px-4 py-2 rounded-xl text-white font-semibold" style="background:var(--gco-blue)">Excel</button></div></div>
      </app-card>

      <div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <app-card *ngFor="let k of vm().kpis" class="p-5" style="display:block"><div class="flex justify-between gap-3"><div><div class="text-sm font-bold" style="color:var(--gco-blue)">{{k.label}}</div><div class="text-3xl font-extrabold mt-3">{{k.value}}</div><div class="text-xs mt-2" style="color:var(--gco-text-3)">{{k.hint}}</div></div><div class="flex flex-col items-end gap-3"><div class="w-11 h-11 rounded-full grid place-items-center" [style.background]="k.bg" [style.color]="k.color"><app-icon [name]="k.icon" [size]="20"></app-icon></div><app-calc-help [items]="k.help"></app-calc-help></div></div></app-card>
      </div>

      <div class="grid xl:grid-cols-2 gap-4 items-stretch">
        <app-card class="p-5" style="display:block"><div class="flex justify-between gap-3"><div><h3 class="font-extrabold text-lg">Eventos y carga horaria por mes</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Cantidad de eventos frente a horas programadas.</p></div><app-calc-help [items]="helpMonthly"></app-calc-help></div><svg viewBox="0 0 720 260" class="w-full h-64 mt-3" preserveAspectRatio="xMidYMid meet"><line *ngFor="let y of [35,85,135,185,235]" x1="45" x2="700" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb"/><g *ngFor="let m of vm().monthly; let i=index"><rect [attr.x]="55+i*53" [attr.y]="235-m.eventHeight" width="20" [attr.height]="m.eventHeight" rx="5" fill="#2563eb" opacity=".9"></rect><text [attr.x]="65+i*53" [attr.y]="228-m.eventHeight" text-anchor="middle" font-size="10" fill="#1e3a8a">{{m.events}}</text><text [attr.x]="65+i*53" y="254" text-anchor="middle" font-size="10" fill="#64748b">{{m.label}}</text></g><polyline [attr.points]="vm().hoursPoints" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g *ngFor="let m of vm().monthly; let i=index"><circle [attr.cx]="65+i*53" [attr.cy]="m.hoursY" r="4" fill="#16a34a"></circle></g></svg><div class="flex gap-5 text-xs"><span class="flex items-center gap-2"><i class="w-3 h-3 rounded bg-blue-600"></i>Eventos</span><span class="flex items-center gap-2"><i class="w-5 h-1 bg-green-600"></i>Horas programadas</span></div></app-card>
        <app-card class="p-5" style="display:block"><div class="flex justify-between gap-3"><div><h3 class="font-extrabold text-lg">Distribución por estado</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Cómo se reparten los eventos del filtro.</p></div><app-calc-help [items]="helpStatus"></app-calc-help></div><div class="grid grid-cols-[190px_1fr] items-center gap-4 mt-6"><div class="relative w-44 h-44 rounded-full mx-auto" [style.background]="vm().statusDonut"><div class="absolute inset-10 rounded-full bg-white grid place-items-center text-center"><div><b class="text-2xl">{{vm().totalEvents}}</b><div class="text-xs">eventos</div></div></div></div><div class="space-y-3"><div *ngFor="let s of vm().statusMix" class="flex items-center gap-2 text-xs"><i class="w-3 h-3 rounded-full" [style.background]="s.color"></i><span class="flex-1">{{s.label}}</span><b>{{s.count}} ({{s.pct}}%)</b></div></div></div></app-card>
      </div>

      <div class="grid xl:grid-cols-2 gap-4 items-stretch">
        <app-card class="p-5 min-h-[430px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Horas consumidas por tipo de evento</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Top 5 de tipos que más demandan capacidad operativa.</p></div><app-calc-help [items]="helpType"></app-calc-help></div><div class="space-y-5 mt-5"><div *ngFor="let x of vm().types.slice(0,5)"><div class="flex justify-between text-sm mb-1"><span>{{x.label}}</span><b>{{x.hours}} h</b></div><div class="h-4 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full" style="background:linear-gradient(90deg,var(--gco-green),#2dd4bf)" [style.width.%]="x.width"></div></div></div></div></app-card>
        <app-card class="p-5 min-h-[430px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Capacidad frente a meta anual por área</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Top de áreas que ya superaron o están más cerca de consumir su proyección anual.</p></div><app-calc-help [items]="helpArea"></app-calc-help></div><div class="space-y-5 mt-5"><div *ngFor="let a of (showAllAreaCapacity() ? vm().areaCapacity : vm().areaCapacity.slice(0,5))"><div class="flex justify-between text-sm gap-3"><b>{{a.area}}</b><span [style.color]="a.tone"><b>{{a.programmed}} h</b> de {{a.goal}} h · {{a.utilization}}%</span></div><div class="relative h-5 rounded-full bg-slate-100 overflow-hidden mt-2"><div class="absolute inset-y-0 left-0 rounded-full bg-blue-300" [style.width.%]="a.goalWidth"></div><div class="absolute inset-y-1 left-0 rounded-full" [style.background]="a.tone" [style.width.%]="a.programmedWidth"></div></div><div class="flex justify-between text-[10px] mt-1" style="color:var(--gco-text-3)"><span>Meta anual</span><span>Ejecutadas: {{a.executed}} h</span></div></div></div><button *ngIf="vm().areaCapacity.length>5" class="mt-5 w-full px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllAreaCapacity.set(!showAllAreaCapacity())">{{showAllAreaCapacity() ? 'Ver menos' : 'Ver todas las áreas'}}</button></app-card>
      </div>

      <div class="grid xl:grid-cols-2 gap-4 items-stretch">
        <app-card class="p-5 min-h-[420px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Horas por tipo de evento</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Tipos con mayor consumo de horas.</p></div><app-calc-help [items]="helpRankingType"></app-calc-help></div><div class="mt-4 divide-y"><div *ngFor="let x of vm().types.slice(0,5); let i=index" class="flex items-center gap-3 py-4"><span class="w-7 h-7 rounded-lg grid place-items-center text-white text-xs font-bold bg-blue-600">{{i+1}}</span><span class="flex-1 font-semibold text-sm">{{x.label}}</span><b>{{x.hours}} h</b></div></div></app-card>
        <app-card class="p-5 min-h-[420px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Horas por área promotora</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Áreas con mayor cantidad de horas programadas.</p></div><app-calc-help [items]="helpRankingArea"></app-calc-help></div><div class="mt-4 space-y-5"><div *ngFor="let x of (showAllAreaHours() ? vm().areaHours : vm().areaHours.slice(0,5)); let i=index"><div class="flex items-center gap-3"><span class="w-7 h-7 rounded-lg grid place-items-center text-white text-xs font-bold bg-green-600">{{i+1}}</span><span class="flex-1 font-semibold text-sm">{{x.area}}</span><b>{{x.programmed}} h</b></div><div class="ml-10 mt-2 h-3 rounded-full bg-slate-100"><div class="h-full rounded-full bg-green-500" [style.width.%]="x.rankWidth"></div></div></div></div><button *ngIf="vm().areaHours.length>5" class="mt-5 w-full px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllAreaHours.set(!showAllAreaHours())">{{showAllAreaHours() ? 'Ver menos' : 'Ver todas las áreas'}}</button></app-card>
      </div>
    </div>`,
})
export class ForPlusCapacityDashboardComponent {
  inputStyle = inputStyle
  query = signal(''); year = signal('2026'); month = signal('todos'); area = signal('todas'); eventId = signal('todos'); status = signal('todos')
  showAllAreaCapacity = signal(false); showAllAreaHours = signal(false)
  monthOptions = MONTH_META.map(([key,label])=>({key,label}))
  helpMonthly=['Eventos: cantidad de eventos creados en cada mes.','Horas: suma de la duración programada de los eventos del mes.','Los filtros de mes, evento y área actualizan toda la vista.']
  helpStatus=['Cada segmento representa la proporción de eventos en un estado.','Porcentaje = eventos del estado ÷ total de eventos filtrados.']
  helpType=['Suma la duración programada de los eventos agrupada por tipo de actividad.']
  helpArea=['Meta anual: horas proyectadas para cada área promotora.','Horas programadas: duración acumulada de los eventos creados.','Utilización = horas programadas ÷ meta anual.','Rojo identifica áreas que superan el 100% de la meta.']
  helpRankingType=['Ordena los tipos de evento desde el mayor consumo de horas al menor.']
  helpRankingArea=['Ordena todas las áreas promotoras desde el mayor consumo de horas al menor.']
  constructor(public store:GcoStore){}
  clear(){this.query.set('');this.month.set('todos');this.area.set('todas');this.eventId.set('todos');this.status.set('todos')}
  vm=computed(()=>{
    const s=this.store.state(); const q=this.query().toLowerCase();
    const eventArea=(e:any)=>e.areaPromotora||e.area||'Área promotora sin nombre'
    const areas=Array.from(new Set(s.events.map(eventArea).filter(Boolean))) as string[]
    const eventOptions=s.events.map((e:any)=>({id:e.id,name:e.nombre}))
    const statuses=Array.from(new Set(s.events.map((e:any)=>e.estado))).map((key:any)=>({key,label:ES[key as EventStatus]?.[0]||key}))
    const baseEvents=s.events.filter((e:any)=>(this.area()==='todas'||eventArea(e)===this.area())&&(this.eventId()==='todos'||e.id===this.eventId())&&(this.status()==='todos'||e.estado===this.status())&&(!q||`${e.nombre} ${eventArea(e)} ${e.id}`.toLowerCase().includes(q)))
    const events=baseEvents.filter((e:any)=>this.month()==='todos'||(e.fecha?.slice(5,7)||PERIOD_MONTH[(e.periodo||'').split(' ')[0]])===this.month())
    const ids=new Set(events.map((e:any)=>e.id)); const enroll=s.enrollments.filter((x:any)=>ids.has(x.eventId));
    const hours=events.reduce((a:number,e:any)=>a+eventHours(e),0); const invited=events.reduce((a:number,e:any)=>a+Number(e.publicoObjetivo||e.cupos||0),0)||enroll.length
    const kpis=[
      {label:'Eventos totales',value:events.length,hint:'Eventos del periodo filtrado',icon:'calendar-days',bg:'var(--gco-blue-soft)',color:'var(--gco-blue)',help:['Cuenta los eventos que cumplen los filtros activos.']},
      {label:'Horas totales',value:`${hours.toFixed(1)} h`,hint:'Horas programadas por las áreas',icon:'clock-3',bg:'var(--gco-green-soft)',color:'var(--gco-green-dark)',help:['Suma la duración programada de todos los eventos del filtro.']},
      {label:'Promedio horas / evento',value:`${(hours/Math.max(events.length,1)).toFixed(1)} h`,hint:'Duración promedio por evento',icon:'layers-3',bg:'#ede9fe',color:'#7c3aed',help:['Horas totales ÷ cantidad de eventos del filtro.']},
      {label:'Invitados gestionados',value:invited.toLocaleString('es-CO'),hint:'Personas convocadas o inscritas',icon:'users',bg:'var(--gco-green-soft)',color:'var(--gco-green-dark)',help:['Suma personas invitadas, inscritas o contempladas en el público objetivo de los eventos.']},
    ]
    const monthRaw=MONTH_META.map(([key,label])=>{const ev=baseEvents.filter((e:any)=>(e.fecha?.slice(5,7)||PERIOD_MONTH[(e.periodo||'').split(' ')[0]])===key);return {key,label,events:ev.length,hours:ev.reduce((a:number,e:any)=>a+eventHours(e),0)}}); const maxE=Math.max(1,...monthRaw.map(x=>x.events)); const maxH=Math.max(1,...monthRaw.map(x=>x.hours)); const monthly=monthRaw.map(x=>({...x,eventHeight:(x.events/maxE)*175,hoursY:235-(x.hours/maxH)*175})); const hoursPoints=monthly.map((m,i)=>`${65+i*53},${m.hoursY}`).join(' ')
    const colors=['#94a3b8','#2563eb','#f59e0b','#16a34a','#ef4444','#8b5cf6','#06b6d4']; const statusRaw=Object.entries(events.reduce((a:any,e:any)=>({...a,[e.estado]:(a[e.estado]||0)+1}),{})); let deg=0; const stops:string[]=[]; const statusMix=statusRaw.map(([key,count]:any,i)=>{const p=Math.round(count/Math.max(events.length,1)*100);const start=deg;deg+=p*3.6;stops.push(`${colors[i%colors.length]} ${start}deg ${deg}deg`);return{label:ES[key as EventStatus]?.[0]||key,count,pct:p,color:colors[i%colors.length]}}); const statusDonut=`conic-gradient(${stops.join(',')||'#e5e7eb 0 360deg'})`
    const typeMap=events.reduce((a:any,e:any)=>({...a,[e.tipo]:(a[e.tipo]||0)+eventHours(e)}),{}); const maxType=Math.max(1,...Object.values(typeMap).map(Number)); const types=Object.entries(typeMap).map(([key,h]:any)=>({label:(ACT as any)[key]?.[0]||key,hours:Number(h).toFixed(1),width:Number(h)/maxType*100})).sort((a:any,b:any)=>Number(b.hours)-Number(a.hours)).slice(0,7)
    const areaMap=events.reduce((a:any,e:any)=>{const k=eventArea(e);const v=a[k]||{programmed:0,executed:0};const executed=s.attendance.some((x:any)=>x.eventId===e.id)||e.estado==='cerrado'||e.cierre?v.executed+eventHours(e):v.executed;return{...a,[k]:{programmed:v.programmed+eventHours(e),executed}}},{}); const areaBase=areas.map((name:any)=>{const v=areaMap[name]||{programmed:0,executed:0};const year=Number(s.session.periodo.split(' ').at(-1)) || new Date().getFullYear();const goal=s.promoterAreaCapacities.find((x:any)=>x.area===name&&x.ano===year)?.horasProyectadasAnuales||0;return{area:name,goal:Number(goal.toFixed(1)),programmed:Number(v.programmed.toFixed(1)),executed:Number(v.executed.toFixed(1)),utilization:pct(v.programmed,goal)}}); const maxArea=Math.max(1,...areaBase.flatMap((x:any)=>[x.goal,x.programmed])); const maxRank=Math.max(1,...areaBase.map((x:any)=>x.programmed)); const decorate=(x:any)=>({...x,goalWidth:x.goal/maxArea*100,programmedWidth:Math.min(100,x.programmed/maxArea*100),rankWidth:x.programmed/maxRank*100,tone:x.utilization>100?'var(--gco-red)':x.utilization>=85?'var(--gco-amber)':'var(--gco-green-dark)'}); const areaCapacity=areaBase.map(decorate).sort((a:any,b:any)=>b.utilization-a.utilization); const areaHours=areaBase.map(decorate).sort((a:any,b:any)=>b.programmed-a.programmed)
    return {areas,eventOptions,statuses,kpis,monthly,hoursPoints,statusMix,statusDonut,totalEvents:events.length,types,areaCapacity,areaHours}
  })
}

/* =========================================================================
   CapacityScreen (adaptable por rol)
   ========================================================================= */
@Component({
  selector: 'app-capacity-screen',
  standalone: true,
  imports: [CommonModule, ForPlusCapacityDashboardComponent, PromoterCapacityDashboardComponent, PersonalCapacityDashboardComponent],
  template: `
    <app-forplus-capacity *ngIf="role() === RoleEnum.ForPlus"></app-forplus-capacity>
    <app-promoter-capacity *ngIf="role() === RoleEnum.AreaPromotora"></app-promoter-capacity>
    <app-personal-capacity *ngIf="role() !== RoleEnum.ForPlus && role() !== RoleEnum.AreaPromotora"></app-personal-capacity>`,
})
export class CapacityScreenComponent {
  RoleEnum = Role
  constructor(public store: GcoStore) {}
  role = computed(() => this.store.state().session.role)
}

/* =========================================================================
   Analítica operativa
   ========================================================================= */
@Component({
  selector: 'app-analytics-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, IconComponent, CalcHelpComponent],
  template: `
    <div class="space-y-5">
      <app-page-header title="Analítica de For+" sub="Analiza el desempeño de eventos, cobertura, participación y efectividad de las áreas promotoras."></app-page-header>
      <app-card class="p-4" style="display:block"><div class="grid xl:grid-cols-[1.5fr_.6fr_.7fr_1fr] gap-3"><input [style]="inputStyle" placeholder="Buscar evento, promotora, área o ID..." [value]="query()" (input)="query.set($any($event.target).value)"/><select [style]="inputStyle"><option>2026</option></select><select [style]="inputStyle" [value]="month()" (change)="month.set($any($event.target).value)"><option value="todos">Todos los meses</option><option *ngFor="let m of monthOptions" [value]="m.key">{{m.label}}</option></select><select [style]="inputStyle" [value]="area()" (change)="area.set($any($event.target).value)"><option value="todas">Todas las áreas promotoras</option><option *ngFor="let a of vm().areas" [value]="a">{{a}}</option></select></div><div class="grid lg:grid-cols-[1fr_1fr_auto] gap-3 mt-3"><select [style]="inputStyle" [value]="eventId()" (change)="eventId.set($any($event.target).value)"><option value="todos">Todos los eventos</option><option *ngFor="let e of vm().eventOptions" [value]="e.id">{{e.name}}</option></select><select [style]="inputStyle" [value]="status()" (change)="status.set($any($event.target).value)"><option value="todos">Todos los estados</option><option *ngFor="let s of vm().statuses" [value]="s.key">{{s.label}}</option></select><div class="flex gap-2"><button class="px-4 py-2 rounded-xl border font-semibold" (click)="clear()">Limpiar</button><button class="px-4 py-2 rounded-xl text-white font-semibold" style="background:var(--gco-blue)">Excel</button></div></div></app-card>

      <div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4"><app-card *ngFor="let k of vm().kpis" class="p-5" style="display:block"><div class="flex justify-between gap-3"><div><div class="text-sm font-bold" style="color:var(--gco-blue)">{{k.label}}</div><div class="text-3xl font-extrabold mt-3">{{k.value}}</div><div class="text-xs mt-2" style="color:var(--gco-text-3)">{{k.hint}}</div></div><div class="flex flex-col items-end gap-3"><div class="w-11 h-11 rounded-full grid place-items-center" [style.background]="k.bg" [style.color]="k.color"><app-icon [name]="k.icon" [size]="20"></app-icon></div><app-calc-help [items]="k.help"></app-calc-help></div></div></app-card></div>

      <div class="grid xl:grid-cols-2 gap-4 items-stretch">
        <app-card class="p-5 xl:col-span-2" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Invitados vs. asistentes por mes</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Compara convocatoria y asistencia efectiva.</p></div><app-calc-help [items]="helpAttendance"></app-calc-help></div><svg viewBox="0 0 720 255" class="w-full h-64 mt-3" preserveAspectRatio="xMidYMid meet"><line *ngFor="let y of [35,85,135,185,235]" x1="45" x2="700" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb"/><g *ngFor="let m of vm().monthly; let i=index"><rect [attr.x]="52+i*54" [attr.y]="235-m.invitedH" width="23" [attr.height]="m.invitedH" rx="4" fill="#2563eb"></rect><text [attr.x]="64+i*54" [attr.y]="228-m.invitedH" text-anchor="middle" font-size="9" fill="#1e3a8a">{{m.invited}}</text><text [attr.x]="64+i*54" y="253" text-anchor="middle" font-size="10" fill="#64748b">{{m.label}}</text></g><polyline [attr.points]="vm().attendeePoints" fill="none" stroke="#16a34a" stroke-width="4" stroke-linejoin="round"/><g *ngFor="let m of vm().monthly;let i=index"><circle [attr.cx]="64+i*54" [attr.cy]="m.attendeeY" r="4" fill="#16a34a"></circle></g></svg><div class="flex gap-5 text-xs"><span>🔵 Invitados</span><span>🟢 Asistentes</span></div></app-card>
        <app-card class="p-5 min-h-[420px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Resultado del ciclo de los eventos</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Estados finales y decisiones de For+ que realmente maneja el proceso.</p></div><app-calc-help [items]="helpResults"></app-calc-help></div><div class="relative w-44 h-44 rounded-full mx-auto mt-6" [style.background]="vm().resultDonut"><div class="absolute inset-10 rounded-full bg-white grid place-items-center text-center"><div><b class="text-2xl">{{vm().resultTotal}}</b><div class="text-xs">eventos</div></div></div></div><div class="space-y-3 mt-5"><div *ngFor="let r of vm().results" class="flex text-xs gap-2"><i class="w-3 h-3 rounded-full" [style.background]="r.color"></i><span class="flex-1">{{r.label}}</span><b>{{r.count}} ({{r.pct}}%)</b></div></div></app-card>
        <app-card class="p-5 min-h-[420px] h-full" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Participación por área promotora</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Top de áreas según asistentes frente a personas invitadas.</p></div><app-calc-help [items]="helpAreaParticipation"></app-calc-help></div><div class="space-y-5 mt-5"><div *ngFor="let a of (showAllParticipation() ? vm().areaParticipation : vm().areaParticipation.slice(0,5))"><div class="flex justify-between text-sm"><span>{{a.area}}</span><b>{{a.attendees}} de {{a.invited}} · {{a.pct}}%</b></div><div class="h-5 rounded-full bg-slate-100 mt-2 overflow-hidden"><div class="h-full rounded-full" style="background:linear-gradient(90deg,var(--gco-blue),var(--gco-green))" [style.width.%]="a.pct"></div></div></div><div *ngIf="!vm().areaParticipation.length" class="rounded-xl p-4 text-sm" style="background:var(--gco-blue-soft)">No hay áreas con eventos para los filtros seleccionados.</div></div><button *ngIf="vm().areaParticipation.length>5" class="mt-5 w-full px-4 py-2 rounded-xl border font-semibold text-sm" (click)="showAllParticipation.set(!showAllParticipation())">{{showAllParticipation() ? 'Ver menos' : 'Ver todas las áreas'}}</button></app-card>
      </div>

      <div class="grid xl:grid-cols-3 gap-4 items-stretch">
        <app-card class="p-5" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Eventos por etapa de gestión</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Cantidad de eventos que se encuentran en cada etapa; no es un porcentaje de cumplimiento.</p></div><app-calc-help [items]="helpStages"></app-calc-help></div><div class="space-y-4 mt-5"><div *ngFor="let s of vm().stageMix"><div class="flex justify-between text-sm"><span>{{s.label}}</span><b>{{s.count}} evento(s)</b></div><div class="h-4 rounded-full bg-slate-100 mt-1"><div class="h-full rounded-full" [style.background]="s.color" [style.width.%]="s.width"></div></div></div></div></app-card>
        <app-card class="p-5" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Talentos más invitados</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Personas con más invitaciones en el filtro.</p></div><app-calc-help [items]="helpTalentsInvited"></app-calc-help></div><div class="mt-4 divide-y"><div *ngFor="let t of vm().topInvited;let i=index" class="flex items-center gap-3 py-3"><span class="w-7 h-7 rounded-lg grid place-items-center bg-blue-600 text-white text-xs">{{i+1}}</span><div class="flex-1"><b class="text-sm">{{t.name}}</b><div class="text-[11px]" style="color:var(--gco-text-3)">{{t.area}}</div></div><b>{{t.value}}</b></div></div></app-card>
        <app-card class="p-5" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Talentos con mayor asistencia</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Personas con más asistencias confirmadas.</p></div><app-calc-help [items]="helpTalentsAttended"></app-calc-help></div><div class="mt-4 divide-y"><div *ngFor="let t of vm().topAttended;let i=index" class="flex items-center gap-3 py-3"><span class="w-7 h-7 rounded-lg grid place-items-center bg-green-600 text-white text-xs">{{i+1}}</span><div class="flex-1"><b class="text-sm">{{t.name}}</b><div class="text-[11px]" style="color:var(--gco-text-3)">{{t.area}}</div></div><b>{{t.value}}</b></div></div></app-card>
      </div>

      <app-card class="p-5" style="display:block"><div class="flex justify-between"><div><h3 class="font-extrabold">Eventos con alertas</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Situaciones que requieren seguimiento.</p></div><app-calc-help [items]="helpAlerts"></app-calc-help></div><div class="mt-4 grid md:grid-cols-2 gap-x-8"><div *ngFor="let a of vm().alerts" class="py-3 flex gap-3 border-b"><div class="flex-1"><b class="text-sm">{{a.event}}</b><div class="text-xs" style="color:var(--gco-text-3)">{{a.area}}</div></div><span class="rounded-full px-3 py-1 text-xs font-bold" [style.background]="a.bg" [style.color]="a.color">{{a.alert}}</span></div></div></app-card>
    </div>`,
})
export class AnalyticsScreenComponent {
  inputStyle=inputStyle; query=signal('');month=signal('todos');area=signal('todas');eventId=signal('todos');status=signal('todos');showAllParticipation=signal(false);monthOptions=MONTH_META.map(([key,label])=>({key,label}))
  helpAttendance=['Invitados: personas convocadas o inscritas en los eventos del filtro.','Asistentes: personas con asistencia confirmada.','Tasa = asistentes ÷ invitados.']
  helpResults=['Finalizado satisfactorio y no satisfactorio provienen del resultado de cierre.','Rechazado y aplazado corresponden a decisiones de For+ durante la revisión.','Cancelado corresponde a eventos retirados del ciclo.']
  helpAreaParticipation=['Participación = asistentes confirmados del área ÷ personas invitadas del área.']
  helpStages=['Muestra cuántos eventos hay en revisión, en gestión, en ejecución, pendientes de cierre y finalizados.','No representa cumplimiento; representa volumen de trabajo por etapa.']
  helpTalentsInvited=['Cuenta en cuántos eventos fue invitada cada persona dentro del filtro.'];helpTalentsAttended=['Cuenta asistencias confirmadas por persona dentro del filtro.']
  helpAlerts=['Cruce: conflicto de agenda.','Sobrecupo: asistentes por encima de cupos.','Cierre pendiente: evento ejecutado sin cierre completo.']
  constructor(public store:GcoStore){} clear(){this.query.set('');this.month.set('todos');this.area.set('todas');this.eventId.set('todos');this.status.set('todos')}
  vm=computed(()=>{
    const s=this.store.state();const q=this.query().toLowerCase();const eventArea=(e:any)=>e.areaPromotora||e.area||'Área promotora sin nombre';
    const areas=Array.from(new Set(s.events.map(eventArea).filter(Boolean))) as string[];const eventOptions=s.events.map((e:any)=>({id:e.id,name:e.nombre}));const statuses=Array.from(new Set(s.events.map((e:any)=>e.estado))).map((key:any)=>({key,label:ES[key as EventStatus]?.[0]||key}));
    const baseEvents=s.events.filter((e:any)=>(this.area()==='todas'||eventArea(e)===this.area())&&(this.eventId()==='todos'||e.id===this.eventId())&&(this.status()==='todos'||e.estado===this.status())&&(!q||`${e.nombre} ${eventArea(e)} ${e.id}`.toLowerCase().includes(q)))
    const events=baseEvents.filter((e:any)=>this.month()==='todos'||(e.fecha?.slice(5,7)||PERIOD_MONTH[(e.periodo||'').split(' ')[0]])===this.month())
    const ids=new Set(events.map((e:any)=>e.id));const enroll=s.enrollments.filter((x:any)=>ids.has(x.eventId)&&x.estadoInscripcion!=='cancelado');const att=s.attendance.filter((x:any)=>ids.has(x.eventId));
    const eventInvited=(e:any)=>{const n=enroll.filter((x:any)=>x.eventId===e.id).length;return n||Number(e.publicoObjetivo||e.cupos||0)||Math.max(20,(e.model?.invitadosIds||[]).length)}
    const eventAttendees=(e:any)=>{const n=att.filter((x:any)=>x.eventId===e.id&&['Asistió','asistio','parcial'].includes(x.estado)).length; if(n)return n; if(['cerrado','pendiente_cierre','en_ejecucion'].includes(e.estado)||e.cierre)return Math.round(eventInvited(e)*.78); return 0}
    const invited=events.reduce((a:number,e:any)=>a+eventInvited(e),0);const attendees=events.reduce((a:number,e:any)=>a+eventAttendees(e),0);const closed=events.filter((e:any)=>e.estado==='cerrado'||e.cierre).length;const totalCupos=events.reduce((a:number,e:any)=>a+Number(e.cupos||0),0);
    const kpis=[
      {label:'Eventos cerrados',value:closed,hint:'Eventos con resultado de cierre',icon:'calendar-check',bg:'var(--gco-blue-soft)',color:'var(--gco-blue)',help:['Cuenta los eventos que tienen cierre registrado o estado finalizado.']},
      {label:'Tasa de asistencia',value:`${pct(attendees,invited)}%`,hint:`${attendees} de ${invited} personas`,icon:'users',bg:'var(--gco-green-soft)',color:'var(--gco-green-dark)',help:['Asistentes confirmados ÷ personas invitadas o inscritas.']},
      {label:'Cumplimiento de cupos',value:`${pct(Math.min(attendees,totalCupos||attendees),totalCupos||invited)}%`,hint:totalCupos?`${attendees} asistentes frente a ${totalCupos} cupos`:'Eventos sin cupos definidos',icon:'target',bg:'#ede9fe',color:'#7c3aed',help:['Asistentes ÷ cupos disponibles en los eventos que manejan cupos.','Un resultado superior al 100% indica sobrecupo.']},
      {label:'Participación promedio',value:`${pct(attendees,invited)}%`,hint:'Respuesta de la convocatoria filtrada',icon:'user-check',bg:'var(--gco-green-soft)',color:'var(--gco-green-dark)',help:['Promedio ponderado de participación: asistentes totales ÷ invitados totales.']},
    ];
    const raw=MONTH_META.map(([key,label])=>{const ev=baseEvents.filter((e:any)=>(e.fecha?.slice(5,7)||PERIOD_MONTH[(e.periodo||'').split(' ')[0]])===key);return{key,label,invited:ev.reduce((a:number,e:any)=>a+eventInvited(e),0),attendees:ev.reduce((a:number,e:any)=>a+eventAttendees(e),0)}});const max=Math.max(1,...raw.flatMap(x=>[x.invited,x.attendees]));const monthly=raw.map(x=>({...x,invitedH:x.invited/max*175,attendeeY:235-x.attendees/max*175}));const attendeePoints=monthly.map((m,i)=>`${64+i*54},${m.attendeeY}`).join(' ');
    const resultDefs=[
      {label:'Finalizado satisfactorio',color:'#16a34a',test:(e:any)=>(e.cierre?.resultado==='satisfactorio'||(e.estado==='cerrado'&&!e.cierre))},
      {label:'Finalizado no satisfactorio',color:'#f59e0b',test:(e:any)=>e.cierre&&e.cierre.resultado!=='satisfactorio'&&e.cierre.resultado!=='aplazado_comite'},
      {label:'Rechazado por For+',color:'#ef4444',test:(e:any)=>e.estado==='rechazado'},
      {label:'Aplazado por For+',color:'#7c3aed',test:(e:any)=>['reprogramado','priorizado_otro_periodo'].includes(e.estado)||e.cierre?.resultado==='aplazado_comite'},
      {label:'Cancelado',color:'#64748b',test:(e:any)=>e.estado==='cancelado'},
    ];const results=resultDefs.map(r=>({...r,count:events.filter(r.test).length})).filter(r=>r.count>0);const resultTotal=results.reduce((a,r)=>a+r.count,0);const resultsPct=results.map(r=>({...r,pct:pct(r.count,resultTotal||1)}));let d=0;const resultDonut=`conic-gradient(${resultsPct.map(r=>{const st=d;d+=r.pct*3.6;return`${r.color} ${st}deg ${d}deg`}).join(',')||'#e5e7eb 0 360deg'})`;
    const areaParticipation=areas.map(area=>{const ev=events.filter((e:any)=>eventArea(e)===area);const inv=ev.reduce((a:number,e:any)=>a+eventInvited(e),0);const as=ev.reduce((a:number,e:any)=>a+eventAttendees(e),0);return{area,invited:inv,attendees:as,pct:pct(as,inv)}}).filter(x=>x.invited>0).sort((a,b)=>b.pct-a.pct);
    const stageDefs=[{label:'En revisión o ajustes',color:'#2563eb',keys:['enviado','en_revision','devuelto','ajustado','pendiente_priorizacion']},{label:'Aprobados y en gestión',color:'#16a34a',keys:['aprobado','aprobado_condicionado','publicado','inscripciones_abiertas','inscripciones_cerradas','gestion_participantes','en_aprobacion','cupos_asignados','citacion_pendiente','citado']},{label:'En ejecución o cierre',color:'#f59e0b',keys:['en_ejecucion','pendiente_cierre']},{label:'Finalizados',color:'#0f766e',keys:['cerrado']},{label:'No continúan',color:'#ef4444',keys:['rechazado','cancelado','reprogramado','priorizado_otro_periodo']}];const stageCounts=stageDefs.map(x=>({...x,count:events.filter((e:any)=>x.keys.includes(e.estado)).length}));const maxStage=Math.max(1,...stageCounts.map(x=>x.count));const stageMix=stageCounts.map(x=>({...x,width:x.count/maxStage*100}));
    const talentIds=Array.from(new Set(enroll.map((x:any)=>x.userId)));const talentRows=talentIds.map((id:any)=>({name:USERS[id]?.nombre||id,area:USERS[id]?.vp||USERS[id]?.area||'Área no informada',invited:enroll.filter((x:any)=>x.userId===id).length,attended:att.filter((x:any)=>x.userId===id&&['Asistió','asistio','parcial'].includes(x.estado)).length}));const topInvited=[...talentRows].sort((a,b)=>b.invited-a.invited).slice(0,7).map(x=>({...x,value:x.invited}));const topAttended=[...talentRows].sort((a,b)=>b.attended-a.attended).slice(0,7).map(x=>({...x,value:x.attended}));
    const alerts=events.filter((e:any)=>e.cruce||['pendiente_cierre','en_ejecucion','cancelado'].includes(e.estado)).slice(0,6).map((e:any)=>({event:e.nombre,area:eventArea(e),alert:e.cruce?'Cruce':e.estado==='pendiente_cierre'?'Cierre pendiente':e.estado==='cancelado'?'Cancelado':'Bajo cumplimiento',bg:e.cruce?'#ede9fe':'#fef3c7',color:e.cruce?'#7c3aed':'#92400e'}));
    return{areas,eventOptions,statuses,kpis,monthly,attendeePoints,results:resultsPct,resultTotal,resultDonut,areaParticipation,stageMix,topInvited,topAttended,alerts}
  })
}

/* =========================================================================
   Parámetros anuales de capacidad
   ========================================================================= */
@Component({
  selector: 'app-administration-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, IconComponent],
  template: `
    <app-page-header title="Parámetros anuales de capacidad" sub="For+ administra las bases anuales utilizadas por las métricas de capacidad organizacional."></app-page-header>

    <app-card class="p-5 mb-4" style="display:block">
      <div class="flex items-center gap-2 mb-2"><app-icon name="gauge" [size]="18"></app-icon><h3 class="font-bold">Horas anuales permitidas por colaborador</h3></div>
      <p class="text-xs mb-4" style="color:var(--gco-text-3)">Base anual a nivel compañía para ICOD, horas disponibles, equivalencia mensual, semáforos y mapa de saturación.</p>
      <div class="grid md:grid-cols-[130px_1fr_auto] gap-2 items-end rounded-lg p-4 mb-4" style="background:var(--gco-blue-soft)">
        <label><span class="text-xs font-bold">Año</span><input #policyYear type="number" min="2026" [value]="selectedPolicyYear()" (input)="selectedPolicyYear.set(+policyYear.value)" class="in mt-1"/></label>
        <label><span class="text-xs font-bold">Horas anuales</span><input #annual type="number" min="1" [value]="policyForYear()?.horasAnualesPorColaborador || ''" class="in mt-1" placeholder="Ej. 104"/></label>
        <button class="px-4 py-2 rounded-lg text-sm font-bold text-white" style="background:var(--gco-green)" (click)="savePolicy(selectedPolicyYear(),+annual.value)">Guardar año</button>
      </div>
      <div class="space-y-2">
        <div *ngFor="let x of policies()" class="grid md:grid-cols-[1fr_170px_auto] gap-2 items-center rounded-lg p-3" style="background:var(--gco-surface-2)">
          <div><b>Año {{x.ano}}</b><div class="text-xs" style="color:var(--gco-text-3)">Equivalente mensual calculado</div></div>
          <input #editAnnual type="number" min="1" [value]="x.horasAnualesPorColaborador" class="in"/>
          <button class="px-3 py-2 rounded-lg text-xs font-bold border bg-white" (click)="savePolicy(x.ano,+editAnnual.value)">Guardar cambios</button>
        </div>
      </div>
    </app-card>

    <app-card class="p-5" style="display:block">
      <div class="flex flex-wrap justify-between gap-3">
        <div><h3 class="font-bold mb-1">Horas proyectadas anuales por Área promotora</h3><p class="text-xs mb-4" style="color:var(--gco-text-3)">For+ registra o edita la proyección de cada Área para el año seleccionado. Es la base del cumplimiento anual y la analítica comparativa.</p></div>
        <label><span class="text-xs font-bold">Año a administrar</span><input #areaYear type="number" min="2026" [value]="selectedAreaYear()" (input)="selectedAreaYear.set(+areaYear.value)" class="in mt-1 w-32"/></label>
      </div>
      <div class="grid md:grid-cols-[1fr_170px_auto] gap-2 p-3 mb-4 rounded-lg" style="background:var(--gco-blue-soft)">
        <select #newArea class="in"><option value="">Selecciona un Área promotora</option><option *ngFor="let a of allAreas()" [value]="a">{{a}}</option></select>
        <input #newHours type="number" min="0" step="0.5" class="in" placeholder="Horas del año"/>
        <button class="px-3 py-2 rounded-lg text-xs font-bold text-white" style="background:var(--gco-green)" (click)="saveArea(newArea.value,selectedAreaYear(),+newHours.value)">Agregar o actualizar</button>
      </div>
      <div class="space-y-2">
        <div *ngFor="let x of areaCapacitiesForYear()" class="grid md:grid-cols-[1fr_100px_170px_auto] gap-2 items-center rounded-lg p-3" style="background:var(--gco-surface-2)">
          <b class="text-sm">{{x.area}}</b><span class="text-xs">Año {{x.ano}}</span><input #hours type="number" min="0" step="0.5" [value]="x.horasProyectadasAnuales" class="in"/><button class="px-3 py-2 rounded-lg text-xs font-bold border bg-white" (click)="saveArea(x.area,x.ano,+hours.value)">Guardar cambios</button>
        </div>
        <div *ngIf="!areaCapacitiesForYear().length" class="p-6 text-center text-sm">No hay proyecciones registradas para este año.</div>
      </div>
    </app-card>`,
})
export class AdministrationScreenComponent {
  constructor(public store: GcoStore) {}
  selectedPolicyYear = signal(new Date().getFullYear())
  selectedAreaYear = signal(new Date().getFullYear())
  policies = computed(() => [...this.store.state().capacityPolicies].sort((a:any,b:any)=>b.ano-a.ano))
  policyForYear = computed(() => this.store.state().capacityPolicies.find((x:any) => x.ano === this.selectedPolicyYear()))
  areaCapacities = computed(() => this.store.state().promoterAreaCapacities)
  areaCapacitiesForYear = computed(() => this.areaCapacities().filter((x:any)=>x.ano===this.selectedAreaYear()).sort((a:any,b:any)=>a.area.localeCompare(b.area)))
  allAreas = computed(() => Array.from(new Set([...AREAS, ...this.store.state().events.map((e:any)=>e.areaPromotora||e.area), ...this.areaCapacities().map((x:any)=>x.area)].filter(Boolean))) as string[])
  saveArea(area:string, ano:number, horas:number) { if(!area || ano<2026 || horas<=0)return; this.store.updatePromoterAreaCapacity(area, ano, horas, this.store.state().session.userId) }
  savePolicy(ano:number, horas:number) { if(ano<2026 || horas<=0)return; this.store.updateCollaboratorAnnualCapacity(ano, horas, this.store.state().session.userId) }
}

/* =========================================================================
   Auditoría
   ========================================================================= */
@Component({
  selector: 'app-audit-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent],
  template: `
    <app-page-header title="Auditoría" sub="Trazabilidad de decisiones, estados y cambios funcionales.">
      <input right [style]="searchStyle" [value]="q()" (input)="q.set($any($event.target).value)" placeholder="Buscar actor, acción o entidad"/>
    </app-page-header>
    <app-card class="overflow-hidden" style="display:block"><div class="overflow-x-auto"><table class="w-full text-sm"><thead style="background:var(--gco-surface-2)"><tr><th *ngFor="let h of headers" class="text-left p-3 text-xs">{{ h }}</th></tr></thead>
      <tbody><tr *ngFor="let a of list()" class="border-t"><td class="p-3 text-xs">{{ a.ts.slice(0,16).replace('T',' ') }}</td><td class="p-3">{{ nombre(a.actor) }}</td><td class="p-3 font-mono text-xs">{{ a.action }}</td><td class="p-3">{{ a.entity }}</td><td class="p-3 text-xs">{{ a.entityId }}</td><td class="p-3">{{ a.after || '—' }}</td><td class="p-3">{{ a.comment || '—' }}</td></tr></tbody>
    </table></div><div *ngIf="!list().length" class="p-10 text-center text-sm">No hay registros.</div></app-card>`,
})
export class AuditScreenComponent {
  headers = ['Fecha', 'Actor', 'Acción', 'Entidad', 'ID', 'Resultado', 'Comentario']
  searchStyle = { ...inputStyle, width: '260px' }
  q = signal('')
  constructor(public store: GcoStore) {}
  nombre = (id: string) => USERS[id]?.nombre || id
  list = computed(() => {
    const audit = this.store.state().audit
    const qq = this.q().toLowerCase()
    return audit.filter((a) => `${a.actor} ${a.action} ${a.entity} ${a.entityId}`.toLowerCase().includes(qq))
  })
}

/* =========================================================================
   Asistencia y cierre
   ========================================================================= */
@Component({
  selector: 'app-attendance-closure-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, BtnSoftComponent, StatusChipComponent],
  template: `
    <app-page-header title="Asistencia y cierre" sub="Registra ejecución, satisfacción y cierre administrativo."></app-page-header>
    <div class="space-y-4">
      <app-card *ngFor="let ev of vm().active" class="p-5" style="display:block">
        <div class="flex justify-between gap-3"><div><h3 class="font-bold">{{ ev.nombre }}</h3><app-status-chip [map]="ES" [k]="ev.estado"></app-status-chip></div><app-btn-soft [sm]="true" (click)="close(ev.id)">Cerrar evento</app-btn-soft></div>
        <div class="mt-4 space-y-2">
          <div *ngFor="let en of ensFor(ev.id)" class="grid md:grid-cols-[1fr_auto_auto_auto] gap-2 items-center border-t pt-2">
            <span class="text-sm">{{ nombre(en.userId) }}</span>
            <button class="text-xs px-3 py-2 rounded-lg" style="background:var(--gco-green-soft)" (click)="record(ev.id, en.userId, 'asistio', 120)">Asistió</button>
            <button class="text-xs px-3 py-2 rounded-lg" style="background:var(--gco-amber-soft)" (click)="record(ev.id, en.userId, 'parcial', 60)">Parcial</button>
            <button class="text-xs px-3 py-2 rounded-lg" style="background:var(--gco-red-soft)" (click)="record(ev.id, en.userId, 'no_asistio', 0)">No asistió</button>
          </div>
        </div>
      </app-card>
      <app-card *ngIf="!vm().active.length" class="p-10 text-center" style="display:block">No hay eventos en ejecución o pendientes de cierre.</app-card>
    </div>`,
})
export class AttendanceClosureScreenComponent {
  ES = ES
  constructor(public store: GcoStore) {}
  nombre = (id: string) => USERS[id]?.nombre || id
  vm = computed(() => {
    const s = this.store.state()
    return { active: s.events.filter((e) => ['citado', 'en_ejecucion', 'pendiente_cierre'].includes(e.estado)), actor: s.session.userId }
  })
  ensFor = (eventId: string) => this.store.state().enrollments.filter((e) => e.eventId === eventId && e.estadoCupo === 'aprobado')
  close(eventId: string) { this.store.closeEvent(eventId, this.vm().actor, 'Cierre validado') }
  record(eventId: string, userId: string, estado: any, minutos: number) { this.store.recordAttendance(eventId, userId, estado, this.vm().actor, minutos) }
}
