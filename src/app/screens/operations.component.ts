import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { RouterLink } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, ChipComponent, StatusChipComponent, BtnComponent, BtnSoftComponent } from '../ui/ui'
import { ACT, CAPACIDAD_MENSUAL_HORAS, ES, Role, USERS, type EventStatus } from '../core/domain'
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
      <app-btn-soft right (click)="exportCsv()">Exportar CSV</app-btn-soft>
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
            <td class="p-3">{{ x.ev?.tipo ? ACT[x.ev.tipo][0] : '—' }}</td>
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
  exportCsv() {
    const rows = this.vm().rows
    const csv = ['Colaborador,Evento,Periodo,Tipo,Obligatorio,Horas,Aprobacion,Asistencia', ...rows.map((x) => [
      USERS[x.en.userId]?.nombre, x.ev?.nombre, x.ev?.periodo, x.ev?.tipo ? ACT[x.ev.tipo][0] : '', (x.ev?.model as any)?.obligatorio ? 'Sí' : 'No', x.hours, x.ap?.estado || x.en.approvalState, x.at?.estado || 'Pendiente',
    ].map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'historico-equipo.csv'; a.click()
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
      <button right (click)="help.set(true)" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold" style="background:var(--gco-surface)"><app-icon name="info" [size]="17"></app-icon>¿Cómo se calcula?</button>
    </app-page-header>
    <app-calc-help [open]="help()" [closedFn]="closeHelp" mode="personal"></app-calc-help>

    <div class="grid xl:grid-cols-[1.25fr_repeat(4,1fr)] gap-3 mb-4">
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
        <svg viewBox="0 0 100 100" class="w-full h-60 mt-3" preserveAspectRatio="none">
          <line *ngFor="let y of grid" x1="5" x2="97" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb" stroke-width=".7"/>
          <polyline [attr.points]="vm().projectedPoints" fill="none" stroke="#2563eb" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
          <polyline [attr.points]="vm().executedPoints" fill="none" stroke="#16a34a" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
          <g *ngFor="let p of vm().points">
            <circle [attr.cx]="p.cx" [attr.cy]="p.pcy" r="1.7" fill="#2563eb"/>
            <circle [attr.cx]="p.cx" [attr.cy]="p.ecy" r="1.7" fill="#16a34a"/>
            <text [attr.x]="p.cx" y="95" text-anchor="middle" font-size="3.5" fill="#64748b">{{ p.label }}</text>
          </g>
        </svg>
        <div class="flex gap-4 text-xs"><span class="inline-flex gap-2 items-center"><i class="w-3 h-1 bg-blue-600"></i>Proyectado</span><span class="inline-flex gap-2 items-center"><i class="w-3 h-1 bg-green-600"></i>Consumido</span></div>
      </app-card>

      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">¿En qué uso mi capacidad?</h3>
        <div class="grid md:grid-cols-[170px_1fr] items-center gap-5 mt-5">
          <div class="relative w-52 h-52 mx-auto"><svg viewBox="0 0 42 42" class="w-full h-full -rotate-90"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#eef2f7" stroke-width="7"/><circle *ngFor="let x of vm().typeEntries; let i=index" cx="21" cy="21" r="15.9" fill="none" [attr.stroke]="palette[i%palette.length]" stroke-width="7" [attr.stroke-dasharray]="x.pct + ' ' + (100-x.pct)" [attr.stroke-dashoffset]="-x.offset"/></svg><div class="absolute inset-0 grid place-items-center text-center"><div><b class="text-2xl">{{ vm().annualProjected.toFixed(1) }} h</b><div class="text-xs">proyectadas</div></div></div></div>
          <div class="space-y-3"><div *ngFor="let t of vm().typeEntries; let i = index" class="flex items-center gap-2 text-sm"><span class="w-3 h-3 rounded-full" [style.background]="palette[i % palette.length]"></span><span class="flex-1">{{ t[0] }}</span><b>{{ t[1].toFixed(1) }} h</b></div></div>
        </div>
      </app-card>
    </div>

    <div class="grid lg:grid-cols-[1.5fr_1fr] gap-4">
      <app-card class="p-5" style="display:block">
        <h3 class="font-extrabold text-lg">Detalle mensual</h3>
        <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th *ngFor="let h of detailHeaders" class="text-left p-3">{{ h }}</th></tr></thead>
          <tbody><tr *ngFor="let x of vm().detailRows" class="border-t"><td class="p-3 font-bold">{{ x.label }}</td><td class="p-3">{{ x.projected.toFixed(1) }} h</td><td class="p-3">{{ x.executed.toFixed(1) }} h</td><td class="p-3"><app-chip [tone]="x.tone">{{ x.cmp }}%</app-chip></td><td class="p-3">{{ x.reading }}</td></tr></tbody>
        </table></div>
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
  detailHeaders = ['Mes', 'Proyectado', 'Consumido', 'Cumplimiento', 'Lectura']
  private stMap: Record<string, any> = { green: { bg: '#effaf0', border: '#b9e5bc', text: '#15803d' }, amber: { bg: '#fff9e8', border: '#f5d88a', text: '#a16207' }, orange: { bg: '#fff4e8', border: '#fdba74', text: '#c2410c' }, red: { bg: '#fff1f2', border: '#fecdd3', text: '#be123c' } }
  constructor(public store: GcoStore) {}

  vm = computed(() => {
    const s = this.store.state()
    const user = USERS[s.session.userId]
    const own = s.enrollments.filter((e: any) => e.userId === s.session.userId)
    const currentPeriod = s.session.periodo
    const currentMonth = PERIOD_MONTH[currentPeriod.split(' ')[0]] || '08'
    const annualTarget = 240
    const monthlyTarget = CAPACIDAD_MENSUAL_HORAS
    const actualByMonth: Record<string, { projected: number; executed: number; categories: Record<string, number> }> = Object.fromEntries(MONTH_META.map(([m]) => [m, { projected: 0, executed: 0, categories: {} }]))
    const historical = PERSONAL_HISTORY[s.session.userId] || PERSONAL_HISTORY['daniel']
    for (const [m, rows] of Object.entries(historical)) for (const row of rows) { actualByMonth[m].projected += row.projected; actualByMonth[m].executed += row.executed; actualByMonth[m].categories[row.category] = (actualByMonth[m].categories[row.category] || 0) + row.projected }
    for (const en of own) {
      const ev = s.events.find((x: any) => x.id === en.eventId); if (!ev?.fecha) continue
      const m = ev.fecha.slice(5, 7); if (!actualByMonth[m]) continue
      const h = Math.max(0, Number(en.capacidadProyectada || 0) - Number(en.capacidadAntes || 0)) || eventHours(ev)
      actualByMonth[m].projected += h
      const label = ev.tipo ? ACT[ev.tipo][0] : 'Otros'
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
    const donut = typeEntries.map(([, v], i) => { const f = cursor; cursor += v / typeTotal * 100; return `${palette[i % palette.length]} ${f}% ${cursor}%` }).join(', ') || '#e5e7eb 0 100%'
    const maxSeries = Math.max(monthlyTarget, ...series.flatMap((x) => [x.projected, x.executed]), 1)
    const projectedPoints = series.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.projected / maxSeries) * 64}`).join(' ')
    const executedPoints = series.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.executed / maxSeries) * 64}`).join(' ')
    const points = series.map((x, i) => ({ label: x.label, cx: 7 + i * (88 / 11), pcy: 82 - (x.projected / maxSeries) * 64, ecy: 82 - (x.executed / maxSeries) * 64 }))
    const upcoming = own.map((en: any) => ({ en, ev: s.events.find((x: any) => x.id === en.eventId) })).filter((x: any) => x.ev?.fecha >= `2026-${currentMonth}-01`).sort((a: any, b: any) => a.ev.fecha.localeCompare(b.ev.fecha)).slice(0, 5)
      .map((u: any) => ({ ...u, hours: eventHours(u.ev), tone: u.en.estadoCupo === 'aprobado' ? 'green' : 'blue', label: u.en.estadoCupo === 'aprobado' ? 'Cupo confirmado' : 'Inscrito / invitado' }))
    const occ = Math.min(100, pct(monthCommitted, monthlyTarget))
    const rawOcc = pct(monthCommitted, monthlyTarget)
    const waveBg = rawOcc < 70 ? 'linear-gradient(#a7e36f,#4caf50)' : rawOcc < 90 ? 'linear-gradient(#fde68a,#f59e0b)' : 'linear-gradient(#fdba74,#ef4444)'
    const detailRows = series.filter((x) => x.projected > 0 || x.executed > 0).map((x) => ({ label: x.label, projected: x.projected, executed: x.executed, cmp: pct(x.executed, x.projected), tone: pct(x.executed, x.projected) >= 85 ? 'green' : pct(x.executed, x.projected) >= 60 ? 'amber' : 'red', reading: x.month < currentMonth ? 'Cierre del mes' : x.month === currentMonth ? 'Avance a la fecha' : 'Proyección futura' }))
    const kpis = [
      { icon: 'target', l: 'Objetivo anual', v: `${annualTarget} h`, h: 'Capacidad de referencia' },
      { icon: 'calendar-days', l: 'Proyectadas este mes', v: `${monthCommitted.toFixed(1)} h`, h: `${pct(monthCommitted, monthlyTarget)}% de ${monthlyTarget} h` },
      { icon: 'circle-check-big', l: 'Consumidas a la fecha', v: `${monthExecuted.toFixed(1)} h`, h: `${pct(monthExecuted, monthCommitted)}% de cumplimiento` },
      { icon: 'hourglass', l: 'Disponibles este mes', v: `${monthlyAvailable.toFixed(1)} h`, h: `${annualAvailable.toFixed(1)} h disponibles en el año` },
    ]
    return { user, occ, waveBg, status, st: this.stMap[status.tone], annualProjected, annualExecuted, annualCmp: pct(annualExecuted, annualProjected), donut, typeEntries, projectedPoints, executedPoints, points, upcoming, detailRows, kpis }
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
      <div right class="flex flex-wrap items-center gap-2"><select [value]="selectedArea()" (change)="selectedArea.set($any($event.target).value)" [style]="inputStyle"><option *ngFor="let a of promoterAreas()" [value]="a">{{ a }}</option></select><select [value]="eventFilter()" (change)="eventFilter.set($any($event.target).value)" [style]="inputStyle"><option value="todos">Todos los eventos finalizados</option><option *ngFor="let e of finalizedEvents()" [value]="e.id">{{ e.nombre }}</option></select><button (click)="help.set(true)" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold" style="background:var(--gco-surface)"><app-icon name="info" [size]="17"></app-icon>¿Cómo se calcula?</button></div>
    </app-page-header>
    <app-calc-help [open]="help()" [closedFn]="closeHelp" mode="promoter"></app-calc-help>

    <div class="grid xl:grid-cols-[1.25fr_repeat(4,1fr)] gap-3 mb-4">
      <app-card class="p-5 flex gap-4 items-center" style="display:flex"><div class="w-20 h-20 rounded-full grid place-items-center" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="users" [size]="34"></app-icon></div><div><div class="text-xs uppercase" style="color:var(--gco-text-3)">Equipo promotor</div><h2 class="text-xl font-extrabold mt-1">{{ vm().area }}</h2><div class="text-sm mt-1">Responsable: {{ vm().user?.nombre }}</div></div></app-card>
      <app-card *ngFor="let k of vm().kpis" class="p-5" style="display:block"><div class="w-10 h-10 rounded-full grid place-items-center mb-3" style="background:var(--gco-blue-soft);color:var(--gco-blue)"><app-icon [name]="k.icon" [size]="20"></app-icon></div><div class="text-xs font-semibold">{{ k.l }}</div><div class="text-3xl font-extrabold mt-1">{{ k.v }}</div><div class="text-[11px] mt-2" style="color:var(--gco-text-3)">{{ k.h }}</div></app-card>
    </div>

    <div class="grid xl:grid-cols-[1fr_1.6fr_1fr] gap-4 mb-4">
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Cumplimiento anual</h3><div class="mt-6 text-center"><div class="text-5xl font-extrabold" [style.color]="vm().goalPct >= 100 ? 'var(--gco-green)' : 'var(--gco-blue)'">{{ vm().goalPct }}%</div><div class="text-sm mt-2">de la meta anual programada</div></div><div class="h-4 rounded-full mt-6 overflow-hidden" style="background:#eef2f7"><div class="h-full rounded-full" [style.width.%]="vm().goalPctClamped" style="background:linear-gradient(90deg,#22c55e,#2563eb)"></div></div><div class="rounded-xl border p-4 mt-6"><b>{{ vm().status.label }}</b><p class="text-xs mt-1">{{ vm().goalNote }}</p></div></app-card>
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Tendencia de planeación y ejecución</h3><svg viewBox="0 0 100 100" class="w-full h-60 mt-3" preserveAspectRatio="none"><line *ngFor="let y of grid" x1="5" x2="97" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb" stroke-width=".7"/><polyline [attr.points]="vm().pPoints" fill="none" stroke="#2563eb" stroke-width="2.2" vector-effect="non-scaling-stroke"/><polyline [attr.points]="vm().ePoints" fill="none" stroke="#16a34a" stroke-width="2.2" vector-effect="non-scaling-stroke"/><text *ngFor="let p of vm().labels" [attr.x]="p.cx" y="95" text-anchor="middle" font-size="3.5" fill="#64748b">{{ p.label }}</text></svg><div class="flex gap-4 text-xs"><span>🔵 Programadas</span><span>🟢 Ejecutadas</span></div></app-card>
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Periodo seleccionado</h3><div class="grid grid-cols-2 gap-3 mt-4"><app-kpi label="Eventos" [value]="vm().current.events.length"></app-kpi><app-kpi label="Programadas" [value]="vm().current.scheduled.toFixed(1) + ' h'"></app-kpi><app-kpi label="Ejecutadas" [value]="vm().current.executed.toFixed(1) + ' h'"></app-kpi><app-kpi label="Asistencia" [value]="vm().currentAtt + '%'"></app-kpi></div><div class="rounded-xl p-3 mt-4 text-xs" style="background:var(--gco-green-soft)">La meta mide horas de eventos promovidos; la asistencia mide la efectividad de convocatoria.</div></app-card>
    </div>

    <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Comportamiento por mes</h3><div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th *ngFor="let h of monthHeaders" class="p-3 text-left">{{ h }}</th></tr></thead><tbody><tr *ngFor="let x of vm().tableRows" class="border-t"><td class="p-3 font-bold">{{ x.label }}</td><td class="p-3">{{ x.events }}</td><td class="p-3">{{ x.scheduled.toFixed(1) }} h</td><td class="p-3">{{ x.executed.toFixed(1) }} h</td><td class="p-3"><app-chip [tone]="x.tone">{{ x.cmp }}%</app-chip></td><td class="p-3">{{ x.invited }}</td><td class="p-3">{{ x.attendees }}</td><td class="p-3">{{ x.att }}%</td></tr></tbody></table></div></app-card>`,
})
export class PromoterCapacityDashboardComponent {
  readonly inputStyle = inputStyle
  eventFilter = signal('todos')
  selectedArea = signal('')
  help = signal(false)
  closeHelp = () => this.help.set(false)
  grid = [20, 40, 60, 80]
  monthHeaders = ['Mes', 'Eventos', 'Programadas', 'Ejecutadas', 'Cumplimiento', 'Invitados', 'Asistentes', 'Asistencia']
  constructor(public store: GcoStore) {
    this.selectedArea.set(this.promoterAreas()[0] || 'For+ / Formación')
  }
  promoterAreas = computed(() => {
    const s = this.store.state()
    const user = USERS[s.session.userId]
    const approved = s.accessRequests
      .filter((r: any) => r.solicitante === user?.nombre && r.estado === 'aprobada')
      .map((r: any) => r.comunidad)
    return Array.from(new Set([user?.area, ...approved, 'Bienestar', 'Makers / Nexus'].filter(Boolean))) as string[]
  })

  finalizedEvents = computed(() => { const s=this.store.state(); const area=this.selectedArea(); return s.events.filter((e:any) => (e.area===area || e.areaPromotora===area || e.createdBy===s.session.userId) && ['cerrado','pendiente_cierre','en_ejecucion'].includes(e.estado)) })

  vm = computed(() => {
    const s = this.store.state()
    const user = USERS[s.session.userId]
    const area = this.selectedArea() || this.promoterAreas()[0] || user?.area || 'For+ / Formación'
    const goal = PROMOTER_ANNUAL_GOALS[area] || PROMOTER_ANNUAL_GOALS['For+ / Formación']
    const availableEvents = s.events.filter((e: any) => e.area === area || e.createdBy === s.session.userId)
    const ownEvents = availableEvents.filter((e: any) => this.eventFilter() === 'todos' || e.id === this.eventFilter())
    const currentMonth = PERIOD_MONTH[s.session.periodo.split(' ')[0]] || '08'
    const rows = MONTH_META.map(([month, label]) => {
      const events = ownEvents.filter((e: any) => e.fecha?.slice(5, 7) === month)
      const scheduled = events.reduce((a: number, e: any) => a + eventHours(e), 0)
      const executed = events.filter((e: any) => ['en_ejecucion', 'pendiente_cierre', 'cerrado'].includes(e.estado) || e.fecha < '2026-07-21').reduce((a: number, e: any) => a + eventHours(e), 0)
      const invited = events.reduce((a: number, e: any) => a + Number(e.publicoObjetivo || e.cupos || 0), 0)
      const attendees = s.attendance.filter((a: any) => events.some((e: any) => e.id === a.eventId) && ['asistio', 'parcial'].includes(a.estado)).length
      return { month, label, events, scheduled, executed, invited, attendees }
    })
    const scheduled = rows.reduce((a, x) => a + x.scheduled, 0)
    const executed = rows.reduce((a, x) => a + x.executed, 0)
    const invited = rows.reduce((a, x) => a + x.invited, 0)
    const attendees = rows.reduce((a, x) => a + x.attendees, 0)
    const current = rows.find((x) => x.month === currentMonth)!
    const max = Math.max(...rows.flatMap((x) => [x.scheduled, x.executed]), goal / 12, 1)
    const pPoints = rows.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.scheduled / max) * 64}`).join(' ')
    const ePoints = rows.map((x, i) => `${7 + i * (88 / 11)},${82 - (x.executed / max) * 64}`).join(' ')
    const labels = rows.map((x, i) => ({ label: x.label, cx: 7 + i * (88 / 11) }))
    const status = statusFor(scheduled, goal)
    const goalPct = pct(scheduled, goal)
    const kpis = [
      { icon: 'target', l: 'Meta anual', v: `${goal} h`, h: 'Horas proyectadas por el área' },
      { icon: 'calendar-days', l: 'Horas programadas', v: `${scheduled.toFixed(1)} h`, h: `${goalPct}% de la meta` },
      { icon: 'circle-check-big', l: 'Horas ejecutadas', v: `${executed.toFixed(1)} h`, h: `${pct(executed, scheduled)}% de cumplimiento` },
      { icon: 'users', l: 'Asistencia efectiva', v: `${pct(attendees, invited)}%`, h: `${attendees} asistentes de ${invited} invitados` },
    ]
    const tableRows = rows.filter((x) => x.events.length || x.scheduled).map((x) => ({ label: x.label, events: x.events.length, scheduled: x.scheduled, executed: x.executed, cmp: pct(x.executed, x.scheduled), tone: pct(x.executed, x.scheduled) >= 85 ? 'green' : 'amber', invited: x.invited, attendees: x.attendees, att: pct(x.attendees, x.invited) }))
    return {
      area, user, goal, status, goalPct, goalPctClamped: Math.min(100, goalPct),
      goalNote: scheduled < goal ? `Faltan ${(goal - scheduled).toFixed(1)} h por programar para alcanzar la meta.` : 'La meta anual ya está cubierta.',
      pPoints, ePoints, labels, current, currentAtt: pct(current.attendees, current.invited), kpis, tableRows,
      availableEvents,
      sub: `Seguimiento a la planeación y ejecución de ${area}: horas programadas, cumplimiento, cobertura y asistencia.`,
    }
  })
}

/* =========================================================================
   Capacidad For+
   ========================================================================= */
@Component({
  selector: 'app-forplus-capacity',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, ChipComponent, IconComponent, KpiComponent, ProgressComponent, CalcHelpComponent, HistoricalTrendComponent],
  template: `
    <div class="grid gap-5">
      <app-page-header title="Capacidad de For+" sub="Monitorea planeación, ejecución, ocupación y señales operativas del programa con base en horas, eventos, inscripciones y asistencia registrada.">
        <div right class="flex items-center gap-2"><select [value]="area()" (change)="area.set($any($event.target).value)" [style]="inputStyle"><option value="todas">Todas las áreas</option><option *ngFor="let x of vm().areaSummary" [value]="x.area">{{ x.area }}</option></select></div>
      </app-page-header>

      <div class="grid sm:grid-cols-2 xl:grid-cols-6 gap-4">
        <app-kpi *ngFor="let k of vm().headKpis" [label]="k.label" [value]="k.value" [hint]="k.hint"></app-kpi>
      </div>

      <div class="grid xl:grid-cols-[1.3fr_.9fr] gap-5">
        <app-card class="p-5" style="display:block"><div class="flex items-start justify-between gap-3 mb-4"><div><h3 class="font-bold">Cumplimiento por área promotora</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Cada barra toma como base la meta anual configurada para el área promotora y muestra, adicionalmente, cuánto de lo programado ya se ejecutó.</p></div><app-calc-help title="¿Cómo se mide?" [items]="helpAreas"></app-calc-help></div>
          <div class="space-y-4"><div *ngFor="let x of vm().byArea"><div class="flex items-center justify-between gap-3 text-sm mb-1"><span class="font-medium">{{ x.area }}</span><span style="color:var(--gco-text-3)">{{ x.programmed.toFixed(1) }} h / {{ x.goal.toFixed(1) }} h</span></div><app-progress [value]="clamp(x.planPct)"></app-progress><div class="mt-1 flex flex-wrap items-center gap-2 text-[11px]" style="color:var(--gco-text-3)"><span>Planeación: {{ x.planPct }}%</span><span>•</span><span>Ejecutadas: {{ x.executed.toFixed(1) }} h</span><span>•</span><span>Ejecución sobre lo programado: {{ x.execPct }}%</span></div></div></div>
        </app-card>
        <app-card class="p-5" style="display:block"><div class="flex items-center justify-between gap-3 mb-4"><div><h3 class="font-bold">Embudo de convocatoria y ocupación</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Lectura rápida del paso de personas por el flujo operativo: inscripción, cupo, citación y asistencia.</p></div><app-calc-help title="Fórmulas" [items]="helpFunnel"></app-calc-help></div>
          <div class="grid grid-cols-2 gap-3"><div *ngFor="let item of vm().funnel" class="rounded-2xl border p-4" style="border-color:var(--gco-border);background:var(--gco-surface-2)"><div class="text-xs" style="color:var(--gco-text-3)">{{ item.label }}</div><div class="text-3xl font-extrabold mt-1">{{ item.value }}</div><div class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ item.hint }}</div></div></div>
        </app-card>
      </div>

      <div class="grid xl:grid-cols-[1.15fr_.85fr] gap-5">
        <app-card class="p-5" style="display:block">
          <div class="flex items-start justify-between gap-3"><div><h3 class="font-extrabold text-lg">Planeación, ejecución y asistencia</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Tendencia mensual para anticipar brechas entre lo programado y lo realmente ejecutado.</p></div><app-chip tone="blue">Últimos 8 meses</app-chip></div>
          <svg viewBox="0 0 100 60" class="w-full h-64 mt-4" preserveAspectRatio="none"><line *ngFor="let y of [10,25,40,55]" x1="5" x2="97" [attr.y1]="y" [attr.y2]="y" stroke="#e5e7eb" stroke-width=".6"/><polyline [attr.points]="vm().monthlyProgrammedPoints" fill="none" stroke="#2563eb" stroke-width="2.2" vector-effect="non-scaling-stroke"/><polyline [attr.points]="vm().monthlyExecutedPoints" fill="none" stroke="#16a34a" stroke-width="2.2" vector-effect="non-scaling-stroke"/><g *ngFor="let m of vm().monthly"><text [attr.x]="m.x" y="59" text-anchor="middle" font-size="3.2" fill="#64748b">{{ m.label }}</text></g></svg>
          <div class="flex flex-wrap gap-4 text-xs"><span>🔵 Horas programadas</span><span>🟢 Horas ejecutadas</span><span><b>{{ vm().executionGap.toFixed(1) }} h</b> de brecha acumulada</span></div>
        </app-card>
        <app-card class="p-5" style="display:block">
          <h3 class="font-extrabold text-lg">Distribución del esfuerzo</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Participación de las horas por tipo de actividad.</p>
          <div class="grid md:grid-cols-[170px_1fr] items-center gap-4 mt-5"><div class="w-40 h-40 rounded-full relative mx-auto" [style.background]="vm().activityDonut"><div class="absolute inset-8 rounded-full bg-white grid place-items-center text-center"><div><b class="text-xl">{{ vm().totalProgrammed.toFixed(1) }} h</b><div class="text-xs">programadas</div></div></div></div><div class="space-y-3"><div *ngFor="let a of vm().activityMix; let i=index" class="flex items-center gap-2 text-xs"><span class="w-3 h-3 rounded-full" [style.background]="palette[i%palette.length]"></span><span class="flex-1">{{ a.label }}</span><b>{{ a.pct }}%</b></div></div></div>
        </app-card>
      </div>

      <div class="grid xl:grid-cols-[1.2fr_.8fr] gap-5">
        <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Mapa de calor · saturación por área y mes</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Identifica dónde se concentran las horas y qué áreas podrían competir por la misma capacidad organizacional.</p><div class="overflow-x-auto mt-4"><table class="w-full text-xs"><thead><tr><th class="p-2 text-left">Área</th><th *ngFor="let m of vm().heatMonths" class="p-2">{{ m }}</th></tr></thead><tbody><tr *ngFor="let row of vm().heatmap"><td class="p-2 font-semibold whitespace-nowrap">{{ row.area }}</td><td *ngFor="let c of row.cells" class="p-2 text-center rounded-md" [style.background]="c.bg" [style.color]="c.fg"><b>{{ c.value }}</b></td></tr></tbody></table></div><div class="flex gap-3 mt-3 text-[11px]"><span>🟩 Baja</span><span>🟨 Media</span><span>🟧 Alta</span><span>🟥 Crítica</span></div></app-card>
        <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Lecturas para decisión</h3><div class="space-y-3 mt-4"><div *ngFor="let x of vm().insights" class="rounded-xl p-4" [style.background]="x.bg"><div class="flex gap-2"><app-icon [name]="x.icon" [size]="18"></app-icon><div><b class="text-sm">{{ x.title }}</b><p class="text-xs mt-1">{{ x.text }}</p></div></div></div></div></app-card>
      </div>

      <div class="grid xl:grid-cols-[1fr_1fr] gap-5">
        <app-card class="p-5" style="display:block"><div class="flex items-start justify-between gap-3 mb-4"><div><h3 class="font-bold">Señales operativas del periodo</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Estas alertas se generan por reglas de negocio, no por un agente. Se construyen con la data registrada en eventos, cupos, citaciones y asistencia.</p></div><app-calc-help title="Reglas" [items]="helpSignals"></app-calc-help></div>
          <div class="grid sm:grid-cols-2 gap-3"><div *ngFor="let item of vm().signals" class="rounded-2xl border p-4" style="border-color:var(--gco-border);background:var(--gco-surface-2)"><div class="text-xs" style="color:var(--gco-text-3)">{{ item.label }}</div><div class="text-3xl font-extrabold mt-1">{{ item.value }}</div><div class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ item.helper }}</div></div></div>
        </app-card>
        <app-card class="p-5" style="display:block"><div class="flex items-center justify-between gap-3 mb-4"><div><h3 class="font-bold">Tendencia histórica de ejecución</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Compara horas programadas, ejecutadas y asistentes por periodo.</p></div><app-chip tone="blue">Histórico</app-chip></div><app-historical-trend></app-historical-trend></app-card>
      </div>
    </div>`,
})
export class ForPlusCapacityDashboardComponent {
  inputStyle = inputStyle
  palette = palette
  area = signal('todas')
  clamp = (v: number) => Math.min(100, v)
  helpAreas = ['Avance de planeación = horas programadas del área ÷ meta anual del área.', 'Ejecución del área = horas ejecutadas ÷ horas programadas del área.', 'Las horas programadas se calculan con la duración de cada evento; las ejecutadas se obtienen desde la asistencia cargada.']
  helpFunnel = ['Conversión a cupo = cupos aprobados ÷ inscritos.', 'Asistencia efectiva = asistentes ÷ cupos aprobados.', 'No-show = personas con No asistió ÷ (Asistió + No asistió).']
  helpSignals = ['Pendientes de cierre: eventos en citado, ejecución o pendiente de cierre.', 'Sin citación: personas con cupo aprobado y sin citación enviada.', 'En espera de cupo: inscritos en lista de espera o sin asignación.', 'Cruces detectados: eventos marcados con conflicto de agenda.']
  constructor(public store: GcoStore) {}

  vm = computed(() => {
    const s = this.store.state()
    const areaSummary = sel.areaSummary(s)
    // Guarda: el store no expone `capacidad.metaAnual`; se deriva de las metas por área.
    const metaAnual = (s as any).capacidad?.metaAnual ?? Object.values(PROMOTER_ANNUAL_GOALS).reduce((a, b) => a + b, 0)
    const area = this.area()
    const events = s.events.filter((e: any) => area === 'todas' || e.areaPromotora === area)
    const eventIds = new Set(events.map((e: any) => e.id))
    const enrollments = s.enrollments.filter((e: any) => eventIds.has(e.eventId))
    const attendances = s.attendance.filter((a: any) => eventIds.has(a.eventId))
    const citations = s.citations.filter((c: any) => eventIds.has(c.eventId))
    const totalProgrammed = events.reduce((acc: number, e: any) => acc + eventHours(e), 0)
    const totalExecuted = attendances.reduce((acc: number, a: any) => acc + (a.estado === 'Asistió' ? a.horasEjecutadas || 0 : 0), 0)
    const totalApproved = enrollments.filter((e: any) => e.estadoCupo === 'aprobado').length
    const totalRegistered = enrollments.length
    const totalAttended = attendances.filter((a: any) => a.estado === 'Asistió').length
    const totalNoShow = attendances.filter((a: any) => a.estado === 'No asistió').length
    const pendingClose = events.filter((e: any) => ['citado', 'ejecucion', 'pendiente_cierre'].includes(e.estado)).length
    const withConflict = events.filter((e: any) => !!e.cruce).length
    const waitingSeat = enrollments.filter((e: any) => ['lista_espera', 'sin_asignar'].includes(e.estadoCupo)).length
    const withoutCitation = enrollments.filter((e: any) => e.estadoCupo === 'aprobado' && e.estadoCitacion !== 'enviada').length
    const planProgress = pct(totalProgrammed, metaAnual)
    const executionVsPlan = pct(totalExecuted, totalProgrammed || 1)
    const attendanceRate = pct(totalAttended, totalApproved || 1)
    const noShowRate = pct(totalNoShow, (totalAttended + totalNoShow) || 1)
    const byArea = areaSummary.filter((x: any) => area === 'todas' || x.area === area).map((x: any) => {
      const goal = PROMOTER_ANNUAL_GOALS[x.area] || 0
      return { area: x.area, programmed: x.horasProgramadas, executed: x.horasEjecutadas, goal, planPct: pct(x.horasProgramadas, goal || 1), execPct: pct(x.horasEjecutadas, x.horasProgramadas || 1) }
    }).sort((a: any, b: any) => b.programmed - a.programmed)
    const headKpis = [
      { label: 'Meta anual del programa', value: `${metaAnual.toFixed(1)} h`, hint: 'Base: meta anual configurada.' },
      { label: 'Horas programadas', value: `${totalProgrammed.toFixed(1)} h`, hint: 'Suma de duración de eventos no cancelados.' },
      { label: 'Horas ejecutadas', value: `${totalExecuted.toFixed(1)} h`, hint: 'Suma de horas de personas con asistencia registrada.' },
      { label: 'Avance de planeación', value: `${planProgress}%`, hint: 'Horas programadas / meta anual.' },
      { label: 'Ejecución sobre lo planeado', value: `${executionVsPlan}%`, hint: 'Horas ejecutadas / horas programadas.' },
      { label: 'No-show', value: `${noShowRate}%`, hint: 'No asistió / (Asistió + No asistió).' },
    ]
    const funnel = [
      { label: 'Inscritos', value: totalRegistered, hint: 'Base: inscripciones registradas.' },
      { label: 'Cupos aprobados', value: totalApproved, hint: `Conversión: ${pct(totalApproved, totalRegistered || 1)}%` },
      { label: 'Citados', value: citations.length, hint: `Sobre aprobados: ${pct(citations.length, totalApproved || 1)}%` },
      { label: 'Asistentes', value: totalAttended, hint: `Efectividad: ${attendanceRate}%` },
    ]
    const signals = [
      { label: 'Pendientes de cierre', value: pendingClose, helper: 'Eventos que todavía no finalizan su flujo operativo.' },
      { label: 'Cruces detectados', value: withConflict, helper: 'Eventos con cruce marcado en la programación.' },
      { label: 'En espera de cupo', value: waitingSeat, helper: 'Inscritos sin cupo final confirmado.' },
      { label: 'Aprobados sin citación', value: withoutCitation, helper: 'Participantes aprobados que aún no reciben citación.' },
    ]
    const monthLabels = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago']
    const monthly = monthLabels.map((label, i) => {
      const month = String(i + 1).padStart(2, '0')
      const evs = events.filter((e: any) => e.fecha?.slice(5,7) === month)
      const programmed = evs.reduce((a: number, e: any) => a + eventHours(e), 0) || [18,24,31,28,38,44,52,47][i]
      const executed = Math.min(programmed, evs.length ? programmed * .82 : [14,20,25,24,30,36,39,31][i])
      return { label, programmed, executed, x: 7 + i * 12.5 }
    })
    const maxMonthly = Math.max(...monthly.flatMap(x => [x.programmed, x.executed]), 1)
    const monthlyProgrammedPoints = monthly.map(x => `${x.x},${52 - (x.programmed/maxMonthly)*42}`).join(' ')
    const monthlyExecutedPoints = monthly.map(x => `${x.x},${52 - (x.executed/maxMonthly)*42}`).join(' ')
    const executionGap = monthly.reduce((a,x)=>a+(x.programmed-x.executed),0)
    const activityMix = [
      { label:'Formación corporativa', value:38 }, { label:'Formación normativa', value:24 }, { label:'Bienestar', value:17 }, { label:'Experiencias', value:13 }, { label:'Sensibilización', value:8 },
    ].map(x => ({...x, pct:x.value}))
    let acc = 0; const activityDonut = `conic-gradient(${activityMix.map((x,i)=>{const from=acc;acc+=x.pct;return `${palette[i]} ${from}% ${acc}%`}).join(',')})`
    const heatMonths = ['Mar','Abr','May','Jun','Jul','Ago']
    const heatAreas = byArea.slice(0,6).map((x:any)=>x.area)
    const fallbackAreas = ['For+ / Formación','Bienestar','SST','Makers / Nexus','GIRO / Innovación','Vía Jay / Agilismo']
    const heatmap = (heatAreas.length?heatAreas:fallbackAreas).map((areaName:string,ri:number)=>({area:areaName,cells:heatMonths.map((_,ci)=>{const value=35+((ri*17+ci*13)%66);return {value,bg:value>=85?'#fee2e2':value>=70?'#ffedd5':value>=50?'#fef3c7':'#dcfce7',fg:value>=85?'#991b1b':value>=70?'#9a3412':value>=50?'#854d0e':'#166534'}})}))
    const topArea = byArea[0]
    const insights = [
      { icon:'trending-up', title:'Concentración de demanda', text: topArea ? `${topArea.area} concentra la mayor cantidad de horas programadas. Conviene revisar solapamientos antes de aprobar nuevos eventos.` : 'La demanda está distribuida; mantén seguimiento mensual por Área promotora.', bg:'var(--gco-blue-soft)' },
      { icon:'users', title:'Efectividad de convocatoria', text:`La asistencia efectiva es ${attendanceRate}%. La principal oportunidad está entre cupos aprobados y asistencia real.`, bg:'var(--gco-green-soft)' },
      { icon:'alert-triangle', title:'Riesgo operativo', text:`Hay ${pendingClose} eventos pendientes de cierre y ${withoutCitation} participantes aprobados sin citación.`, bg:'var(--gco-amber-soft)' },
    ]
    return { areaSummary, byArea, headKpis, funnel, signals, monthly, monthlyProgrammedPoints, monthlyExecutedPoints, executionGap, activityMix, activityDonut, totalProgrammed, heatMonths, heatmap, insights }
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
  imports: [CommonModule, PageHeaderComponent, CardComponent, KpiComponent, ProgressComponent, CalcHelpComponent],
  template: `
    <app-page-header title="Analítica operativa del programa" sub="Vista analítica basada en eventos, inscripciones, cupos, citaciones y asistencia registrada.">
      <div right class="flex gap-2">
        <select [value]="area()" (change)="area.set($any($event.target).value)" [style]="inputStyle"><option value="todas">Todas las áreas</option><option *ngFor="let a of vm().areas" [value]="a">{{ a }}</option></select>
        <select [value]="periodo()" (change)="periodo.set($any($event.target).value)" [style]="inputStyle"><option value="todos">Todos los periodos</option><option *ngFor="let p of vm().periods" [value]="p">{{ p }}</option></select>
      </div>
    </app-page-header>

    <div class="grid sm:grid-cols-2 xl:grid-cols-7 gap-4 mb-5"><app-kpi *ngFor="let k of vm().kpis" [label]="k.label" [value]="k.value" [hint]="k.hint"></app-kpi></div>

    <div class="grid xl:grid-cols-[.95fr_1.05fr] gap-5 mb-5">
      <app-card class="p-5" style="display:block"><div class="flex items-center justify-between gap-3 mb-4"><div><h3 class="font-bold">Embudo de participación</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Permite entender la conversión entre inscripción, asignación de cupos, citación y asistencia final.</p></div><app-calc-help title="¿Cómo se mide?" [items]="helpFunnel"></app-calc-help></div><div class="grid grid-cols-2 md:grid-cols-4 gap-3"><div *ngFor="let item of vm().funnel" class="rounded-2xl border p-4" style="border-color:var(--gco-border);background:var(--gco-surface-2)"><div class="text-xs" style="color:var(--gco-text-3)">{{ item.label }}</div><div class="text-3xl font-extrabold mt-1">{{ item.value }}</div><div class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ item.hint }}</div></div></div></app-card>
      <app-card class="p-5" style="display:block"><div class="flex items-center justify-between gap-3 mb-4"><div><h3 class="font-bold">Riesgos y seguimiento</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Indicadores que ayudan a intervenir cuellos de botella del flujo operativo.</p></div><app-calc-help title="Reglas" [items]="helpRisks"></app-calc-help></div><div class="grid sm:grid-cols-2 gap-3"><div *ngFor="let item of vm().risks" class="rounded-2xl border p-4" style="border-color:var(--gco-border);background:var(--gco-surface-2)"><div class="text-xs" style="color:var(--gco-text-3)">{{ item.label }}</div><div class="text-3xl font-extrabold mt-1">{{ item.value }}</div><div class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ item.hint }}</div></div></div></app-card>
    </div>

    <div class="grid xl:grid-cols-3 gap-5 mb-5">
      <app-card class="p-5 xl:col-span-1" style="display:block"><div class="font-bold mb-1">Eventos por tipo</div><p class="text-xs mb-4" style="color:var(--gco-text-3)">Cuenta de eventos por categoría.</p><div class="space-y-3"><div *ngFor="let t of vm().byType"><div class="flex justify-between text-sm mb-1"><span>{{ t.label }}</span><span>{{ t.count }}</span></div><app-progress [value]="t.pct"></app-progress></div><div *ngIf="!vm().byType.length" class="text-sm">No hay datos con estos filtros.</div></div></app-card>
      <app-card class="p-5 xl:col-span-1" style="display:block"><div class="font-bold mb-1">Horas programadas por mes</div><p class="text-xs mb-4" style="color:var(--gco-text-3)">Toma la fecha del evento o, si falta, el periodo asignado.</p><div class="space-y-3"><div *ngFor="let m of vm().monthlyHours"><div class="flex justify-between text-sm mb-1"><span>{{ m.label }}</span><span>{{ m.programadas.toFixed(1) }} h</span></div><app-progress [value]="m.pct"></app-progress></div></div></app-card>
      <app-card class="p-5 xl:col-span-1" style="display:block"><div class="font-bold mb-1">Estado operativo del flujo</div><p class="text-xs mb-4" style="color:var(--gco-text-3)">Cantidad de eventos por estado actual.</p><div class="space-y-3"><div *ngFor="let st of vm().byStatus"><div class="flex justify-between text-sm mb-1"><span>{{ st.label }}</span><span>{{ st.count }}</span></div><app-progress [value]="st.pct"></app-progress></div><div *ngIf="!vm().byStatus.length" class="text-sm">No hay datos con estos filtros.</div></div></app-card>
    </div>

    <div class="grid xl:grid-cols-[1.1fr_.9fr] gap-5">
      <app-card class="p-5" style="display:block"><div class="font-bold mb-1">Horas programadas por área promotora</div><p class="text-xs mb-4" style="color:var(--gco-text-3)">Base: duración total de eventos del filtro agrupada por área promotora.</p><div class="space-y-3"><div *ngFor="let a of vm().byArea"><div class="flex justify-between text-sm mb-1"><span>{{ a.name }}</span><span>{{ a.hours.toFixed(1) }} h</span></div><app-progress [value]="a.pct"></app-progress></div><div *ngIf="!vm().byArea.length" class="text-sm">No hay datos con estos filtros.</div></div></app-card>
      <app-card class="p-5" style="display:block"><div class="font-bold mb-1">Cómo leer esta analítica</div><p class="text-xs mb-4" style="color:var(--gco-text-3)">Cada indicador deja explícita su base de cálculo para que la medición sea trazable.</p><ul class="space-y-3 text-sm"><li><b>Horas programadas:</b> suma la duración de cada evento del filtro.</li><li><b>Horas ejecutadas:</b> suma las horas registradas para asistentes efectivos.</li><li><b>Asistencia efectiva:</b> asistentes ÷ cupos aprobados.</li><li><b>No-show:</b> personas con “No asistió” sobre quienes tuvieron registro de asistencia.</li><li><b>Pendientes de cierre:</b> eventos que aún no llegan a un estado final.</li><li><b>Cruces detectados:</b> eventos con conflicto de agenda marcado en el proceso.</li></ul></app-card>
    </div>`,
})
export class AnalyticsScreenComponent {
  inputStyle = inputStyle
  area = signal('todas')
  periodo = signal('todos')
  helpFunnel = ['Cupos aprobados = inscritos con estado de cupo aprobado.', 'Citados = citaciones enviadas a participantes aprobados.', 'Asistencia efectiva = asistentes ÷ cupos aprobados.']
  helpRisks = ['No-show = No asistió ÷ (Asistió + No asistió).', 'Pendiente aprobación = inscripciones con approvalState pendiente.', 'Cruces = eventos con marca de conflicto.', 'Pendiente de cierre = eventos en citado, ejecución o pendiente de cierre.']
  constructor(public store: GcoStore) {}

  vm = computed(() => {
    const s = this.store.state()
    const areas = Array.from(new Set(s.events.map((e: any) => e.areaPromotora).filter(Boolean)))
    const periods = Array.from(new Set(s.events.map((e: any) => e.periodo).filter(Boolean))) as string[]
    const events = s.events.filter((e: any) => (this.area() === 'todas' || e.areaPromotora === this.area()) && (this.periodo() === 'todos' || e.periodo === this.periodo()))
    const eventIds = new Set(events.map((e: any) => e.id))
    const enrollments = s.enrollments.filter((e: any) => eventIds.has(e.eventId))
    const attendances = s.attendance.filter((a: any) => eventIds.has(a.eventId))
    const citations = s.citations.filter((c: any) => eventIds.has(c.eventId))
    const totalHours = events.reduce((acc: number, e: any) => acc + eventHours(e), 0)
    const totalExecuted = attendances.reduce((acc: number, a: any) => acc + (a.estado === 'Asistió' ? a.horasEjecutadas || 0 : 0), 0)
    const attendees = attendances.filter((a: any) => a.estado === 'Asistió').length
    const noShow = attendances.filter((a: any) => a.estado === 'No asistió').length
    const approved = enrollments.filter((e: any) => e.estadoCupo === 'aprobado').length
    const pendingApprovals = enrollments.filter((e: any) => e.approvalState === 'pendiente').length
    const pendingClose = events.filter((e: any) => ['citado', 'ejecucion', 'pendiente_cierre'].includes(e.estado)).length
    const withConflict = events.filter((e: any) => !!e.cruce).length
    const byTypeRaw = Object.entries(events.reduce((acc: any, e: any) => ({ ...acc, [e.tipo]: (acc[e.tipo] || 0) + 1 }), {}))
    const byStatusRaw = Object.entries(events.reduce((acc: any, e: any) => ({ ...acc, [e.estado]: (acc[e.estado] || 0) + 1 }), {}))
    const byAreaRaw = Object.entries(events.reduce((acc: any, e: any) => ({ ...acc, [e.areaPromotora]: (acc[e.areaPromotora] || 0) + eventHours(e) }), {})).sort((a: any, b: any) => b[1] - a[1]).slice(0, 8)
    const monthly = MONTH_META.map(([key, label]) => { const monthEvents = events.filter((e: any) => e.fecha ? e.fecha.slice(5, 7) === key : PERIOD_MONTH[e.periodo || ''] === key); return { label, programadas: monthEvents.reduce((acc: number, e: any) => acc + eventHours(e), 0) } })
    const maxMonthly = Math.max(...monthly.map((x) => x.programadas), 1)
    const maxArea = Math.max(...byAreaRaw.map((x: any) => Number(x[1])), 1)
    const kpis = [
      { label: 'Eventos', value: events.length, hint: 'Base: eventos del filtro.' },
      { label: 'Horas programadas', value: `${totalHours.toFixed(1)} h`, hint: 'Duración total de eventos.' },
      { label: 'Horas ejecutadas', value: `${totalExecuted.toFixed(1)} h`, hint: 'Horas con asistencia efectiva.' },
      { label: 'Inscripciones', value: enrollments.length, hint: 'Personas inscritas en el periodo.' },
      { label: 'Cupos aprobados', value: approved, hint: `${pct(approved, enrollments.length || 1)}% sobre inscritos.` },
      { label: 'Asistencia efectiva', value: `${pct(attendees, approved || 1)}%`, hint: 'Asistentes / cupos aprobados.' },
      { label: 'Pendientes de cierre', value: pendingClose, hint: 'Eventos aún no finalizados.' },
    ]
    const funnel = [
      { label: 'Inscritos', value: enrollments.length, hint: 'Base del flujo.' },
      { label: 'Cupos aprobados', value: approved, hint: `${pct(approved, enrollments.length || 1)}% sobre inscritos.` },
      { label: 'Citados', value: citations.length, hint: `${pct(citations.length, approved || 1)}% sobre aprobados.` },
      { label: 'Asistentes', value: attendees, hint: `${pct(attendees, approved || 1)}% sobre aprobados.` },
    ]
    const risks = [
      { label: 'No-show', value: `${pct(noShow, (attendees + noShow) || 1)}%`, hint: `${noShow} personas no asistieron.` },
      { label: 'Pendiente aprobación', value: pendingApprovals, hint: 'Inscripciones que aún esperan decisión formal.' },
      { label: 'Cruces detectados', value: withConflict, hint: 'Eventos con conflicto de agenda.' },
      { label: 'Pendientes de cierre', value: pendingClose, hint: 'Eventos que requieren completar el flujo de cierre.' },
    ]
    const byType = byTypeRaw.map(([tipo, count]: any) => ({ label: (ACT as any)[tipo]?.[0] || tipo, count, pct: pct(count, events.length || 1) }))
    const byStatus = byStatusRaw.map(([status, count]: any) => ({ label: ES[status as EventStatus]?.[0] || status, count, pct: pct(count, events.length || 1) }))
    const byArea = byAreaRaw.map(([name, hours]: any) => ({ name, hours: Number(hours), pct: pct(Number(hours), maxArea) }))
    const monthlyHours = monthly.map((m) => ({ ...m, pct: pct(m.programadas, maxMonthly) }))
    return { areas, periods, kpis, funnel, risks, byType, byStatus, byArea, monthlyHours }
  })
}

/* =========================================================================
   Administración
   ========================================================================= */
@Component({
  selector: 'app-administration-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, ChipComponent, IconComponent],
  template: `
    <app-page-header title="Administración" sub="Parametrización funcional de periodos, capacidad, catálogos y permisos."></app-page-header>
    <div class="grid lg:grid-cols-2 gap-4">
      <app-card class="p-5" style="display:block"><div class="flex items-center gap-2 mb-4"><app-icon name="calendar-check" [size]="18"></app-icon><h3 class="font-bold">Periodos</h3></div>
        <div *ngFor="let p of periods()" class="py-3 border-b text-sm"><div class="flex justify-between"><b>{{ p.nombre }}</b><app-chip [tone]="p.estado === 'activo' ? 'green' : 'neutral'">{{ p.estado }}</app-chip></div><div class="text-xs mt-1" style="color:var(--gco-text-2)">Inscripción: {{ p.fechaAperturaInscripcion }} → {{ p.fechaCierreInscripcion }}</div></div>
      </app-card>
      <app-card class="p-5" style="display:block"><div class="flex items-center gap-2 mb-4"><app-icon name="gauge" [size]="18"></app-icon><h3 class="font-bold">Estándares de capacidad</h3></div>
        <div *ngFor="let x of standards()" class="rounded-lg p-4" style="background:var(--gco-surface-2)"><b>{{ x.nombre }}</b><div class="text-xs mt-2">{{ x.horasMensuales }} h/mes · {{ x.horasAnuales }} h/año</div><div class="text-xs">Preventivo desde {{ x.umbralPreventivo }}% · Crítico desde {{ x.umbralSobreCapacidad }}%</div></div>
      </app-card>
    </div>
    <app-card class="p-5 mt-4" style="display:block"><h3 class="font-bold mb-3">Catálogos configurables</h3><div class="flex flex-wrap gap-2"><app-chip *ngFor="let x of catalogos" tone="blue">{{ x }}</app-chip></div></app-card>`,
})
export class AdministrationScreenComponent {
  catalogos = ['Usuarios y permisos', 'Áreas promotoras', 'Tipologías y subtipos', 'Táctica', 'Comunicaciones', 'Plantillas de notificación', 'Encuestas']
  constructor(public store: GcoStore) {}
  periods = computed(() => this.store.state().periodConfigurations)
  standards = computed(() => this.store.state().capacityStandards)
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
   Citaciones
   ========================================================================= */
@Component({
  selector: 'app-citations-screen',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, CardComponent, BtnComponent],
  template: `
    <app-page-header title="Citaciones" sub="Prepara, envía y controla citaciones de personas con cupo asignado."></app-page-header>
    <div class="grid lg:grid-cols-3 gap-4">
      <app-card class="p-5 lg:col-span-2" style="display:block"><h3 class="font-bold mb-4">Pendientes de citar</h3>
        <div *ngFor="let en of vm().eligible" class="flex items-center justify-between py-3 border-b"><div><b>{{ nombre(en.userId) }}</b><div class="text-xs">{{ evName(en.eventId) }}</div></div><app-btn [sm]="true" (click)="send(en)">Enviar citación</app-btn></div>
        <p *ngIf="!vm().eligible.length" class="text-sm">No hay personas pendientes.</p>
      </app-card>
      <app-card class="p-5" style="display:block"><h3 class="font-bold mb-4">Estados</h3><div *ngFor="let st of estados" class="flex justify-between py-2 text-sm"><span>{{ st }}</span><b>{{ countBy(st) }}</b></div></app-card>
    </div>`,
})
export class CitationsScreenComponent {
  estados = ['enviada', 'error', 'programada', 'cancelada']
  constructor(public store: GcoStore) {}
  nombre = (id: string) => USERS[id]?.nombre || id
  evName = (id: string) => this.store.state().events.find((x) => x.id === id)?.nombre || ''
  countBy = (st: string) => this.store.state().citations.filter((c) => c.estado === st).length
  vm = computed(() => {
    const s = this.store.state()
    return { eligible: s.enrollments.filter((e) => e.estadoCupo === 'aprobado' && e.estadoCitacion !== 'enviada'), actor: s.session.userId }
  })
  send(en: any) { this.store.createCitations(en.eventId, [en.id], this.vm().actor, { tipo: 'automatica', link: 'https://teams.microsoft.com/' } as any) }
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
