import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, ChipComponent, ModalComponent } from '../ui/ui'
import { ACT, CAPACIDAD_MENSUAL_HORAS, TEAM_RISK_LABEL, USERS, teamRisk, type ActivityType } from '../core/domain'
import { GcoStore, sel } from '../core/store'

const palette = ['#2563eb', '#65a30d', '#f59e0b', '#7c3aed', '#0891b2', '#e11d48']
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

@Component({
  selector: 'app-mi-equipo',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, ChipComponent, ModalComponent],
  template: `
    <app-page-header title="Radiografía de capacidad de mi equipo" sub="Consulta la salud general del equipo, los programas con mayor participación y la radiografía individual de cada talento.">
      <div right class="flex gap-2">
        <select class="rounded-xl border px-3 py-2 text-sm" [value]="selectedYear()" (change)="selectedYear.set(+$any($event.target).value)"><option *ngFor="let y of yearOptions" [value]="y">{{ y }}</option></select>
        <select class="rounded-xl border px-3 py-2 text-sm" [value]="selectedId()" (change)="selectedId.set($any($event.target).value)"><option value="todos">Todo el equipo</option><option *ngFor="let x of members()" [value]="x.user.id">{{ x.user.nombre }}</option></select>
        <button (click)="help.set(true)" class="rounded-xl border px-3 py-2 text-sm inline-flex items-center gap-2"><app-icon name="info" [size]="16"></app-icon>¿Cómo se calcula?</button>
      </div>
    </app-page-header>

    <app-modal [open]="help()" (closed)="help.set(false)" title="¿Cómo leer la capacidad del equipo?" [w]="620" [hasFooter]="false">
      <div class="space-y-3 text-sm"><p>La vista suma las horas proyectadas y ejecutadas de los talentos filtrados.</p>
        <ul class="list-disc pl-5 space-y-2"><li><b>Proyectadas:</b> eventos inscritos, invitados o aprobados.</li><li><b>Ejecutadas:</b> horas de asistencia confirmada.</li><li><b>Salud:</b> comparación de horas proyectadas frente a 20 horas mensuales por persona.</li><li><b>Concentración:</b> programas o tipos de actividad con mayor número de horas.</li></ul>
      </div>
    </app-modal>

    <div class="grid xl:grid-cols-[1.25fr_repeat(4,1fr)] gap-3 mb-4">
      <app-card class="p-5 flex items-center gap-4" style="display:flex">
        <img *ngIf="selected()" [src]="selected()!.user.foto || '/placeholder-user.jpg'" class="w-20 h-20 rounded-full object-cover border-4" style="border-color:var(--gco-green-soft)" />
        <div *ngIf="!selected()" class="w-20 h-20 rounded-full grid place-items-center" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="users" [size]="34"></app-icon></div>
        <div><div class="text-xs uppercase" style="color:var(--gco-text-3)">{{ selected() ? 'Talento seleccionado' : 'Equipo del líder' }}</div><h2 class="text-xl font-extrabold mt-1">{{ selected() ? selected()!.user.nombre : leader()?.nombre }}</h2><div class="text-sm mt-1">{{ selected() ? selected()!.user.cargo : view().length + ' personas a cargo' }}</div></div>
      </app-card>
      <app-card *ngFor="let t of tiles()" class="p-5" style="display:block">
        <div class="w-10 h-10 rounded-full grid place-items-center mb-3" style="background:var(--gco-blue-soft);color:var(--gco-blue)"><app-icon [name]="t.icon" [size]="20"></app-icon></div>
        <div class="text-xs font-semibold">{{ t.l }}</div><div class="text-3xl font-extrabold mt-1">{{ t.v }}</div><div class="text-[11px] mt-2" style="color:var(--gco-text-3)">{{ t.h }}</div>
      </app-card>
    </div>

    <div class="grid xl:grid-cols-[1fr_1.4fr_1.2fr] gap-4 mb-4">
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Salud general</h3>
        <div class="mt-6 flex justify-center"><div class="relative w-44 h-64 rounded-[48%_48%_38%_38%/15%_15%_20%_20%] border-4 overflow-hidden" style="border-color:#cbd5e1"><div class="absolute inset-x-0 bottom-0" [style.height.%]="clampPct(occ())" [style.background]="occ()<70?'linear-gradient(#a7e36f,#4caf50)':occ()<90?'linear-gradient(#fde68a,#f59e0b)':'linear-gradient(#fdba74,#ef4444)'"></div><div class="absolute inset-0 grid place-items-center"><div class="bg-white/90 rounded-2xl px-4 py-3 text-center"><b class="text-3xl">{{ occ() }}%</b><div class="text-xs">ocupación proyectada</div></div></div></div></div>
        <div class="rounded-xl p-4 mt-5" [style.background]="health().bg" [style.color]="health().color"><div class="flex gap-2 items-center font-bold"><app-icon name="heart-pulse" [size]="19"></app-icon>{{ health().label }}</div><p class="text-xs mt-1">Asistencia promedio del grupo: {{ averageAttendance() }}%.</p></div>
      </app-card>
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Programas con mayor participación</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Concentración de horas del equipo por tipo de actividad.</p>
        <div class="grid md:grid-cols-[180px_1fr] items-center gap-5 mt-6"><div class="w-40 h-40 rounded-full relative mx-auto" [style.background]="'conic-gradient(' + donut() + ')'"><div class="absolute inset-7 bg-white rounded-full grid place-items-center"><div class="text-center"><b class="text-xl">{{ projected().toFixed(1) }} h</b><div class="text-xs">proyectadas</div></div></div></div>
          <div class="space-y-3"><div *ngFor="let c of categoryEntries(); let i = index" class="flex items-center gap-2 text-sm"><span class="w-3 h-3 rounded-full" [style.background]="palette[i % palette.length]"></span><span class="flex-1">{{ c[0] }}</span><b>{{ c[1].toFixed(1) }} h</b></div></div>
        </div>
      </app-card>
      <app-card class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Distribución de salud</h3>
        <div class="space-y-4 mt-5"><div *ngFor="let k of riskKeys"><div class="flex justify-between text-sm"><span>{{ riskLabel[k] }}</span><b>{{ riskCount(k) }}</b></div><div class="h-2 rounded-full mt-2" style="background:#eef2f7"><div class="h-full rounded-full" [style.width.%]="pctFn(riskCount(k), view().length)" [style.background]="k==='saludable'?'#22c55e':k==='moderado'?'#f59e0b':'#ef4444'"></div></div></div></div>
        <div class="rounded-xl p-3 mt-6 text-xs" style="background:var(--gco-surface-2)">Filtra un talento para revisar sus eventos, aprobaciones y asistencia.</div>
      </app-card>
    </div>

    <app-card *ngIf="!selected()" class="p-5" style="display:block"><h3 class="font-extrabold text-lg">Detalle por talento</h3>
      <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left" *ngFor="let h of ['Talento','Cargo','Proyectadas','Ejecutadas','Disponibles','Salud','Asistencia','Pendientes']">{{ h }}</th></tr></thead>
      <tbody><tr *ngFor="let x of rows()" class="border-t cursor-pointer hover:bg-slate-50" (click)="selectedId.set(x.user.id)">
        <td class="p-3"><div class="flex items-center gap-3"><img [src]="x.user.foto || '/placeholder-user.jpg'" class="w-9 h-9 rounded-full object-cover" /><b>{{ x.user.nombre }}</b></div></td>
        <td class="p-3">{{ x.user.cargo }}</td><td class="p-3">{{ x.projected.toFixed(1) }} h</td><td class="p-3">{{ x.executed.toFixed(1) }} h</td>
        <td class="p-3">{{ maxAvail(x.projected).toFixed(1) }} h</td><td class="p-3"><app-chip [tone]="x.tone">{{ riskLabel[x.risk] }}</app-chip></td>
        <td class="p-3">{{ x.member.asistencia }}%</td><td class="p-3">{{ x.member.pendientes }}</td>
      </tr></tbody></table></div>
    </app-card>

    <app-card *ngIf="selected()" class="p-5" style="display:block">
      <div class="flex justify-between items-center"><h3 class="font-extrabold text-lg">Eventos de {{ selected()!.user.corto }}</h3><app-btn-soft (clicked)="selectedId.set('todos')">Volver al equipo</app-btn-soft></div>
      <div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left" *ngFor="let h of ['Evento','Fecha','Tipo','Obligatorio','Aprobación','Asistencia','Acción']">{{ h }}</th></tr></thead>
      <tbody><tr *ngFor="let x of selectedDetails()" class="border-t">
        <td class="p-3 font-bold">{{ x.ev?.nombre || 'Evento' }}</td><td class="p-3">{{ x.ev?.fecha || '—' }}</td><td class="p-3">{{ x.ev?.tipo ? actLabel(x.ev.tipo) : '—' }}</td>
        <td class="p-3">{{ x.ev?.model?.obligatorio ? 'Sí' : 'No' }}</td><td class="p-3">{{ x.ap?.estado || x.en.approvalState || 'No requiere' }}</td><td class="p-3">{{ x.at?.estado || 'Pendiente' }}</td>
        <td class="p-3"><div *ngIf="x.ap?.estado==='pendiente'; else dash" class="flex gap-2"><app-btn [sm]="true" (clicked)="respond(x.ap.id, 'aprobada')">Aprobar</app-btn><app-btn-soft [sm]="true" (clicked)="respond(x.ap.id, 'rechazada')">Rechazar</app-btn-soft></div><ng-template #dash>—</ng-template></td>
      </tr></tbody></table>
      <p *ngIf="!selectedDetails().length" class="p-8 text-center text-sm">No hay eventos asociados a este talento.</p></div>
    </app-card>`,
})
export class MiEquipoComponent {
  palette = palette
  riskLabel = TEAM_RISK_LABEL
  riskKeys: Array<'saludable' | 'moderado' | 'critico'> = ['saludable', 'moderado', 'critico']
  selectedId = signal<string>('todos')
  selectedYear = signal(2026)
  yearOptions = [2025, 2026, 2027]
  help = signal(false)

  constructor(private store: GcoStore) {}
  private st = computed(() => this.store.state())
  leader = computed(() => USERS[this.st().session.userId])
  members = computed(() => sel.team(this.st()).members.map((m) => ({ member: m, user: Object.values(USERS).find((u) => u.nombre === m.nombre)! })).filter((x) => x.user))
  selected = computed(() => this.members().find((x) => x.user?.id === this.selectedId()))

  rows = computed(() => this.members().map(({ member, user }) => {
    const s = this.st()
    const year = this.selectedYear()
    const ens = s.enrollments.filter((e) => e.userId === user!.id)
    const events = ens.map((en) => ({ en, ev: s.events.find((e) => e.id === en.eventId), at: s.attendance.find((a) => a.eventId === en.eventId && a.userId === en.userId) })).filter(x => !x.ev?.fecha || Number(x.ev.fecha.slice(0,4)) === year)
    const projected = events.reduce((a, x) => a + (Math.max(0, Number(x.en.capacidadProyectada || 0) - Number(x.en.capacidadAntes || 0)) || 2), member.horasMes)
    const executed = events.reduce((a, x) => a + (x.at && ['asistio', 'parcial'].includes(x.at.estado) ? Number(x.at.minutosAsistidos || 0) / 60 : 0), Math.max(0, member.horasMes - 3))
    const categories = events.reduce((acc: Record<string, number>, x) => { const k = x.ev?.tipo ? ACT[x.ev.tipo as ActivityType][0] : 'Otros'; acc[k] = (acc[k] || 0) + 2; return acc }, {})
    const [risk, tone] = teamRisk(projected)
    return { member, user: user!, events, projected, executed, categories, risk, tone }
  }))
  view = computed(() => (this.selected() ? this.rows().filter((x) => x.user.id === this.selectedId()) : this.rows()))
  capacity = computed(() => this.view().length * CAPACIDAD_MENSUAL_HORAS)
  projected = computed(() => this.view().reduce((a, x) => a + x.projected, 0))
  executed = computed(() => this.view().reduce((a, x) => a + x.executed, 0))
  pending = computed(() => this.view().reduce((a, x) => a + x.member.pendientes, 0))
  occ = computed(() => pct(this.projected(), this.capacity()))
  averageAttendance = computed(() => { const v = this.view(); return v.length ? Math.round(v.reduce((a, x) => a + x.member.asistencia, 0) / v.length) : 0 })
  categoryTotals = computed(() => this.view().reduce((acc: Record<string, number>, x) => { Object.entries(x.categories).forEach(([k, val]) => (acc[k] = (acc[k] || 0) + (val as number))); return acc }, {}))
  categoryEntries = computed(() => Object.entries(this.categoryTotals()).sort((a, b) => (b[1] as number) - (a[1] as number)) as [string, number][])
  donut = computed(() => { const ents = this.categoryEntries(); const total = ents.reduce((a, [, v]) => a + v, 0) || 1; let cursor = 0; return ents.map(([, v], i) => { const f = cursor; cursor += (v / total) * 100; return `${palette[i % palette.length]} ${f}% ${cursor}%` }).join(', ') || '#e5e7eb 0 100%' })
  health = computed(() => { const r = this.projected() / (this.capacity() || 1); return r < 0.7 ? { label: 'Saludable', color: '#15803d', bg: '#effaf0' } : r < 0.9 ? { label: 'Preventivo', color: '#a16207', bg: '#fff9e8' } : { label: 'Alta ocupación', color: '#be123c', bg: '#fff1f2' } })
  tiles = computed(() => [
    { icon: 'target', l: 'Capacidad mensual', v: `${this.capacity()} h`, h: `${CAPACIDAD_MENSUAL_HORAS} h por persona` },
    { icon: 'calendar-check', l: 'Horas proyectadas', v: `${this.projected().toFixed(1)} h`, h: `${pct(this.projected(), this.capacity())}% de ocupación` },
    { icon: 'circle-check-big', l: 'Horas ejecutadas', v: `${this.executed().toFixed(1)} h`, h: `${pct(this.executed(), this.projected())}% de cumplimiento` },
    { icon: 'gauge', l: 'Horas disponibles', v: `${Math.max(0, this.capacity() - this.projected()).toFixed(1)} h`, h: `${this.pending()} aprobaciones pendientes` },
  ])
  selectedDetails = computed(() => { const sel2 = this.selected(); if (!sel2) return [] as any[]; const s = this.st(); const year=this.selectedYear(); return s.enrollments.filter((e) => e.userId === sel2.user!.id).map((en) => ({ en, ev: s.events.find((e) => e.id === en.eventId), ap: s.approvals.find((a) => a.enrollmentIds.includes(en.id)), at: s.attendance.find((a) => a.eventId === en.eventId && a.userId === en.userId) })).filter(x => !x.ev?.fecha || Number(x.ev.fecha.slice(0,4))===year) })

  pctFn = pct
  actLabel(t: any) { return ACT[t as keyof typeof ACT]?.[0] || '—' }
  clampPct(v: number) { return Math.min(100, v) }
  maxAvail(projected: number) { return Math.max(0, CAPACIDAD_MENSUAL_HORAS - projected) }
  riskCount(k: string) { return this.view().filter((x) => x.risk === k).length }
  respond(apId: string, decision: 'aprobada' | 'rechazada') { this.store.respondApproval(apId, this.leader()?.correo || 'lider', decision, decision === 'aprobada' ? 'Aprobado desde Mi equipo' : 'Rechazado desde Mi equipo') }
}
