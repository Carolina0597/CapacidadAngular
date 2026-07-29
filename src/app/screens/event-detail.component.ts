import { Component, Input, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ActivatedRoute, RouterLink } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, TextAreaComponent } from '../ui/ui'
import { EventLifecycleComponent } from '../ui/event-lifecycle.component'
import { ACT, USERS, getEventLifecycle, type GcoEvent } from '../core/domain'
import { GcoStore } from '../core/store'

@Component({
  selector: 'app-event-info',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <img *ngIf="img" [src]="img" alt="Pieza del evento" class="w-full max-h-72 object-cover rounded-2xl" />
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let it of items" class="rounded-xl p-3" style="background:var(--gco-surface-2)"><div class="text-[10px] uppercase font-bold" style="color:var(--gco-text-3)">{{ it[0] }}</div><div class="text-sm font-semibold mt-1">{{ val(it[1]) }}</div></div>
      </div>
      <div><b>Objetivo</b><p class="text-sm mt-1">{{ m.objetivo || '—' }}</p></div>
      <div><b>Descripción</b><p class="text-sm mt-1 leading-6">{{ m.descripcion || '—' }}</p></div>
    </div>`,
})
export class EventInfoComponent {
  @Input() ev!: GcoEvent
  get m(): any { return this.ev.model || {} }
  get img() { return this.m.piezaEvento?.urlTemporal || this.m.piezaUrl || this.m.imagen || '/placeholder.jpg' }
  get items(): [string, any][] {
    const ev = this.ev, m = this.m
    return [['Código', ev.id], ['Área promotora', ev.area], ['Responsable', ev.responsable], ['Tipo', ev.tipo ? ACT[ev.tipo][0] : '—'], ['Obligatorio', m.obligatorio || m.obligatorioColaborador ? 'Sí' : 'No'], ['Periodo', ev.periodo], ['Fecha', ev.fecha], ['Modalidad', m.modalidad || ev.sesiones?.[0]?.modalidad], ['Lugar / plataforma', m.lugar || ev.sesiones?.[0]?.lugar], ['Requiere inscripción', m.requiereInscripcion ? 'Sí' : 'No'], ['Cupos', m.requiereCupos ? (m.cuposTotales || ev.cupos) : 'No requiere'], ['Sesiones', ev.sesiones?.length || 1]]
  }
  val(v: any) { if (v === true) return 'Sí'; if (v === false) return 'No'; if (Array.isArray(v)) return v.map((x) => (typeof x === 'object' ? x.nombre || x.correo || JSON.stringify(x) : String(x))).join(', '); if (v && typeof v === 'object') return v.nombre || JSON.stringify(v); return String(v ?? '—') }
}

@Component({
  selector: 'app-people-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="overflow-x-auto"><table class="w-full text-xs"><thead><tr style="background:var(--gco-surface-2)"><th *ngIf="!readonly" class="p-3"></th><th class="text-left p-3" *ngFor="let x of ['Persona','Cargo','Área','Capacidad','Cruce','Aprobación','Cupo','Observaciones']">{{ x }}</th></tr></thead>
    <tbody><tr *ngFor="let en of rows" class="border-t">
      <td *ngIf="!readonly" class="p-3"><input type="checkbox" [checked]="selected.includes(en.id)" (change)="onToggle(en.id, $any($event.target).checked)" /></td>
      <td class="p-3"><div class="flex items-center gap-2"><img [src]="user(en).foto || '/placeholder-user.jpg'" class="w-8 h-8 rounded-full object-cover" /><div><b>{{ user(en).nombre || en.userId }}</b><div class="text-[10px]" style="color:var(--gco-text-3)">{{ user(en).correo }}</div></div></div></td>
      <td class="p-3 font-semibold">{{ user(en).cargo || '—' }}</td>
      <td class="p-3">{{ user(en).area }}</td>
      <td class="p-3">{{ en.capacidadAntes }} → {{ en.capacidadProyectada }} h</td>
      <td class="p-3"><span *ngIf="!en.cruceDetectado" class="inline-flex rounded-full px-2.5 py-1 font-extrabold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">No tiene cruce</span><span *ngIf="en.cruceDetectado" class="inline-flex flex-col rounded-lg px-2.5 py-1.5 font-extrabold" style="background:var(--gco-red-soft);color:var(--gco-red)"><span>CRUCE</span><span class="text-[10px] font-semibold normal-case">Con {{ en.eventoCruceNombre || 'otro evento de la agenda' }}</span></span></td>
      <td class="p-3"><div>{{ en.approvalDecision === 'reprogramada' ? 'Rechazado · Propone nueva fecha' : en.approvalState }}</div><div *ngIf="en.proposedDate" class="text-[10px] mt-1 font-semibold">{{ en.proposedDate }} {{ en.proposedTime || '' }}</div></td>
      <td class="p-3">{{ en.estadoCupo }}</td>
      <td class="p-3">{{ en.approvalComment || en.motivoRechazo || '—' }}</td>
    </tr></tbody></table>
    <div *ngIf="!rows.length" class="py-10 text-center text-sm">No hay personas para mostrar.</div></div>`,
})
export class PeopleTableComponent {
  @Input() rows: any[] = []
  @Input() readonly = false
  @Input() selected: string[] = []
  @Input() onToggleFn?: (id: string, checked: boolean) => void
  user(en: any) { return USERS[en.userId] || {} }
  onToggle(id: string, checked: boolean) { this.onToggleFn?.(id, checked) }
}

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent, PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, TextAreaComponent, EventLifecycleComponent, EventInfoComponent, PeopleTableComponent],
  template: `
    <ng-container *ngIf="ev() as ev; else notFound">
      <app-page-header [crumbs]="['Volver', ev.id]" [title]="ev.nombre" [sub]="life().principal + (life().subestado ? ' · ' + life().subestado : '')">
        <a right [routerLink]="isFor() ? '/gestion-de-eventos' : '/mis-eventos'" class="inline-flex gap-2 items-center text-sm font-bold"><app-icon name="arrow-left" [size]="16"></app-icon>Volver</a>
      </app-page-header>
      <div *ngIf="toast()" class="fixed top-20 right-6 z-50 p-3 rounded-xl text-white" style="background:var(--gco-navy)">{{ toast() }}</div>

      <app-card class="p-5 mb-4" style="display:block"><app-event-lifecycle [event]="ev"></app-event-lifecycle></app-card>
      <div *ngIf="isProm() && displayEnrollments().length" class="flex flex-wrap justify-end gap-2 mb-4"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar personas inscritas</app-btn-soft></div>

      <details *ngIf="isProm() && !['finalizado_satisfactorio','finalizado_no_satisfactorio','cancelado'].includes(life().key)" class="mb-4">
        <summary class="cursor-pointer inline-flex items-center gap-2 text-sm font-bold text-red-700"><app-icon name="calendar-x-2" [size]="16"></app-icon>Cancelar evento</summary>
        <app-card class="p-4 mt-2" style="display:block"><app-text-area [value]="cancelObs()" (valueChange)="cancelObs.set($event)" placeholder="Motivo y observaciones de cancelación"></app-text-area><app-btn-soft (clicked)="cancelEvent()">Confirmar cancelación</app-btn-soft></app-card>
      </details>

      <!-- For+ en revisión -->
      <app-card *ngIf="isFor() && life().key === 'en_revision'" class="p-6" style="display:block">
        <app-event-info [ev]="ev"></app-event-info>
        <div class="mt-6 rounded-xl p-4" style="background:var(--gco-blue-soft)"><b>Decisión de For+ / Comité</b><p class="text-sm mt-1">Toda la información registrada está en esta única vista.</p>
          <div class="flex flex-wrap gap-2 mt-4"><app-btn (clicked)="approveEvent()">Aprobar</app-btn><app-btn-soft (clicked)="setMode('ajustes')">Solicitar ajustes</app-btn-soft><app-btn-soft (clicked)="setMode('rechazar')">Rechazar</app-btn-soft><app-btn-soft (clicked)="setMode('aplazar')">Aplazar</app-btn-soft></div>
          <div *ngIf="decisionMode()" class="mt-4 rounded-xl border bg-white p-4 space-y-3">
            <div><b>{{ decisionMode()==='ajustes'?'¿Qué ajustes se requieren?':decisionMode()==='rechazar'?'Observaciones del rechazo':'Nueva fecha y hora propuestas' }}</b><p class="text-xs mt-1" style="color:var(--gco-text-3)">{{ decisionMode()==='aplazar'?'Define cuándo se revisará o ejecutará nuevamente el evento.':'La observación será visible para el área promotora.' }}</p></div>
            <div *ngIf="decisionMode()==='aplazar'" class="grid sm:grid-cols-2 gap-3"><input type="date" [value]="postponeDate()" (input)="postponeDate.set($any($event.target).value)" class="in" /><input type="time" [value]="postponeTime()" (input)="postponeTime.set($any($event.target).value)" class="in" /></div>
            <app-text-area [value]="decisionObs()" (valueChange)="decisionObs.set($event)" [placeholder]="decisionMode()==='ajustes'?'Describe claramente los cambios requeridos':decisionMode()==='rechazar'?'Explica el motivo del rechazo':'Agrega observaciones sobre el aplazamiento'"></app-text-area>
            <div class="flex justify-end gap-2"><app-btn-soft (clicked)="decisionMode.set(null)">Cancelar</app-btn-soft><app-btn (clicked)="confirmDecision()">Confirmar</app-btn></div>
          </div>
        </div>
      </app-card>

      <!-- Área promotora: borrador -->
      <app-card *ngIf="isProm() && life().key === 'borrador'" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info><div class="flex gap-2 mt-6"><a [routerLink]="'/editar-evento/' + ev.id"><app-btn-soft>Editar</app-btn-soft></a><app-btn (clicked)="resubmit()">Enviar a revisión</app-btn></div></app-card>

      <!-- Área promotora: en revisión -->
      <app-card *ngIf="isProm() && life().key === 'en_revision'" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info><div class="mt-6 rounded-xl p-5 text-center" style="background:var(--gco-blue-soft)"><b>Pendiente de revisión en el próximo Comité de Capacidad Organizacional</b><p class="text-sm mt-2">No debes realizar ninguna gestión adicional hasta recibir la decisión.</p></div></app-card>

      <!-- Área promotora: requiere ajustes -->
      <app-card *ngIf="isProm() && life().key === 'requiere_ajustes'" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info><div class="mt-5 p-4 rounded-xl" style="background:var(--gco-amber-soft)"><b>Observaciones de For+</b><p class="text-sm mt-1">{{ ev.review?.observaciones || lastTraza(ev) || 'Revisa la información solicitada.' }}</p></div><div class="flex gap-2 mt-5"><a [routerLink]="'/editar-evento/' + ev.id"><app-btn-soft>Editar</app-btn-soft></a><app-btn (clicked)="resubmit()">Reenviar</app-btn></div></app-card>

      <!-- Área promotora: evento aplazado por For+ -->
      <app-card *ngIf="isProm() && life().key === 'aplazado'" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info><div class="mt-5 p-4 rounded-xl" style="background:var(--gco-amber-soft)"><b>Evento aplazado por For+</b><p class="text-sm mt-1">{{ ev.review?.observaciones || lastTraza(ev) || 'For+ registró un aplazamiento. Revisa la observación y ajusta la programación.' }}</p><div *ngIf="ev.review?.fechaConfirmada" class="mt-3 grid sm:grid-cols-2 gap-2 text-xs"><div class="rounded-lg bg-white p-3"><b>Fecha propuesta por For+</b><div class="mt-1">{{ ev.review?.fechaConfirmada }}</div></div><div class="rounded-lg bg-white p-3"><b>Hora propuesta</b><div class="mt-1">{{ $any(ev.model)?.horaPropuesta || 'Por confirmar' }}</div></div></div><div class="mt-4 rounded-lg border border-amber-300 bg-white p-3 text-sm"><b>Gestión del área promotora</b><p class="mt-1">Revisa la propuesta, ajusta el evento desde el formulario y reenvíalo a For+ para una nueva validación.</p></div></div><div class="flex gap-2 mt-5"><a [routerLink]="'/editar-evento/' + ev.id"><app-btn-soft>Ajustar evento</app-btn-soft></a><app-btn (clicked)="resubmit()">Reenviar a For+</app-btn></div></app-card>

      <!-- Área promotora: en inscripción -->
      <app-card *ngIf="isProm() && life().key === 'aprobado_en_inscripcion'" class="p-6" style="display:block">
        <div class="flex flex-wrap justify-between gap-3 mb-5"><div><h3 class="font-extrabold">Personas inscritas</h3><p class="text-sm">Aprueba cupos, rechaza o solicita aprobación a un correo específico.</p></div><div class="flex flex-wrap gap-2"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar inscritos en Excel</app-btn-soft><app-btn-soft (clicked)="closeInscripciones()">Cerrar inscripciones</app-btn-soft></div></div>
        <div class="grid sm:grid-cols-2 gap-3 mb-4">
          <div><label class="text-xs font-bold">Filtrar por área</label><select class="in" [value]="areaFilter()" (change)="areaFilter.set($any($event.target).value)"><option value="todas">Todas las áreas</option><option *ngFor="let x of enrollmentAreas()" [value]="x">{{ x }}</option></select></div>
          <div><label class="text-xs font-bold">Filtrar por cargo</label><select class="in" [value]="cargoFilter()" (change)="cargoFilter.set($any($event.target).value)"><option value="todos">Todos los cargos</option><option *ngFor="let x of enrollmentCargos()" [value]="x">{{ x }}</option></select></div>
        </div>
        <div class="flex flex-wrap gap-2 mb-4" *ngIf="selected().length > 0"><input [value]="email()" (input)="email.set($any($event.target).value)" placeholder="correo.aprobador@sistecredito.com" class="px-3 py-2 rounded-lg text-sm border min-w-72" /><app-btn-soft icon="mail" (clicked)="requestApproval()">Solicitar aprobación</app-btn-soft><app-btn (clicked)="approveSeats()">Aprobar cupo</app-btn><app-btn-soft (clicked)="rejectSeats()">Rechazar</app-btn-soft></div>
        <app-people-table [rows]="filteredEnrollments()" [selected]="selected()" [onToggleFn]="toggleSel"></app-people-table>
      </app-card>

      <!-- Área promotora: inscripciones cerradas / pendiente ejecución -->
      <div *ngIf="isProm() && ['aprobado_inscripciones_cerradas','aprobado_pendiente_ejecucion'].includes(life().key)" class="space-y-4">
        <app-card class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info></app-card>
        <app-card class="p-6" style="display:block"><div class="flex flex-wrap justify-between gap-3 mb-3"><h3 class="font-extrabold">Participantes aprobados</h3><div class="flex flex-wrap gap-2"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar inscritos en Excel</app-btn-soft></div></div><app-people-table [rows]="approved()" [readonly]="true"></app-people-table><h3 class="font-extrabold mt-6 mb-3">Personas rechazadas</h3><app-people-table [rows]="rejected()" [readonly]="true"></app-people-table><div class="mt-5 rounded-xl p-4" style="background:var(--gco-blue-soft)">Inscripciones cerradas. El evento está pendiente de la fecha de ejecución.</div></app-card>
      </div>

      <!-- Área promotora: asistencia / cierre -->
      <app-card *ngIf="isProm() && ['aprobado_pendiente_asistencia','aprobado_pendiente_cierre'].includes(life().key)" class="p-6" style="display:block">
        <h3 class="font-extrabold">Ejecución y asistencia</h3><p class="text-sm mt-1 mb-5">Lista precargada con las personas aprobadas o definidas desde el formulario. Marca ✓ si asistió o ✕ si no asistió.</p>
        <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="text-left p-3">Persona</th><th class="text-left p-3">Correo</th><th class="text-left p-3">Estado</th><th class="text-left p-3">Registrar</th></tr></thead>
        <tbody><tr *ngFor="let en of approved()" class="border-t"><td class="p-3"><div class="flex items-center gap-2"><img [src]="userOf(en).foto || '/placeholder-user.jpg'" class="w-8 h-8 rounded-full" /><b>{{ userOf(en).nombre || en.userId }}</b></div></td><td class="p-3">{{ userOf(en).correo }}</td><td class="p-3">{{ attOf(en.userId)?.estado || 'Pendiente' }}</td>
          <td class="p-3"><div class="flex gap-2"><button class="w-9 h-9 rounded-full font-bold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)" (click)="record(en.userId, 'asistio', 120)">✓</button><button class="w-9 h-9 rounded-full font-bold" style="background:var(--gco-red-soft);color:var(--gco-red)" (click)="record(en.userId, 'no_asistio', 0)">✕</button></div></td></tr></tbody></table></div>
        <div class="mt-6"><label class="text-xs font-bold">Observaciones de cierre</label><app-text-area [value]="obs()" (valueChange)="obs.set($event)" placeholder="Describe el resultado del evento"></app-text-area>
          <div class="flex gap-2 mt-3"><app-btn (clicked)="closeOk()">Cerrar con éxito</app-btn><app-btn-soft (clicked)="closeBad()">Cerrar sin éxito</app-btn-soft></div></div>
      </app-card>

      <!-- Colaborador / líder: solo información -->
      <app-card *ngIf="!isProm() && !isFor()" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info></app-card>
      <!-- For+ (no en revisión): información + tabla -->
      <app-card *ngIf="isFor() && life().key !== 'en_revision'" class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info><div class="mt-5"><app-people-table [rows]="displayEnrollments()" [readonly]="true"></app-people-table></div></app-card>
    </ng-container>
    <ng-template #notFound><app-page-header title="Evento no encontrado"></app-page-header></ng-template>`,
})
export class EventDetailComponent {
  toast = signal('')
  selected = signal<string[]>([])
  email = signal('')
  obs = signal('')
  cancelObs = signal('')
  decisionMode = signal<'ajustes' | 'rechazar' | 'aplazar' | null>(null)
  decisionObs = signal('')
  postponeDate = signal('')
  postponeTime = signal('')
  areaFilter = signal('todas')
  cargoFilter = signal('todos')

  private id = signal('')
  constructor(private store: GcoStore, route: ActivatedRoute) { route.paramMap.subscribe((p) => this.id.set(p.get('id') || '')) }

  ev = computed(() => this.store.state().events.find((e) => e.id === this.id()))
  private role = computed(() => this.store.state().session.role)
  actor = computed(() => this.store.state().session.userId)
  private attendance = computed(() => this.store.state().attendance.filter((x) => x.eventId === this.id()))
  private approvals = computed(() => this.store.state().approvals.filter((x) => x.eventId === this.id()))
  private enrollments = computed(() => this.store.state().enrollments.filter((x) => x.eventId === this.id()))
  life = computed(() => { const e = this.ev(); return e ? getEventLifecycle(e, this.attendance().length) : ({ key: '', principal: '', subestado: '', nextAction: '' } as any) })
  isFor = computed(() => this.role() === 'for_plus')
  isProm = computed(() => this.role() === 'area_promotora')
  displayEnrollments = computed(() => this.enrollments().map((en) => { const ap = this.approvals().find((a) => a.enrollmentIds.includes(en.id)); const last = ap?.respuestas?.at(-1); return { ...en, approvalComment: last?.observacion, approvalDecision: last?.decision, proposedDate: last?.nuevaFecha, proposedTime: last?.nuevaHora } }))
  enrollmentAreas = computed(() => [...new Set(this.displayEnrollments().map((x) => this.userOf(x).area).filter(Boolean))].sort())
  enrollmentCargos = computed(() => [...new Set(this.displayEnrollments().map((x) => this.userOf(x).cargo).filter(Boolean))].sort())
  filteredEnrollments = computed(() => this.displayEnrollments().filter((x) => (this.areaFilter() === 'todas' || this.userOf(x).area === this.areaFilter()) && (this.cargoFilter() === 'todos' || this.userOf(x).cargo === this.cargoFilter())))
  approved = computed(() => this.displayEnrollments().filter((x) => x.estadoCupo === 'aprobado'))
  rejected = computed(() => this.displayEnrollments().filter((x) => x.estadoCupo === 'rechazado' || x.approvalState === 'rechazada'))

  toggleSel = (id: string, checked: boolean) => this.selected.update((s) => (checked ? [...s, id] : s.filter((x) => x !== id)))
  userOf(en: any) { return USERS[en.userId] || {} }
  attOf(userId: string) { return this.attendance().find((a) => a.userId === userId) }
  lastTraza(ev: GcoEvent) { return ev.traza.at(-1)?.comentario }
  private flash(x: string) { this.toast.set(x); setTimeout(() => this.toast.set(''), 2500) }
  setMode(m: 'ajustes' | 'rechazar' | 'aplazar') { this.decisionMode.set(m); this.decisionObs.set(''); if (m === 'aplazar') { this.postponeDate.set(''); this.postponeTime.set('') } }

  approveEvent() { const e = this.ev()!; this.store.decideEvent(e.id, 'aprobado', this.actor(), { comentario: 'Aprobado por For+', review: { periodoEjecucion: e.periodo } }); this.flash('Evento aprobado.') }
  confirmDecision() {
    const e = this.ev()!; const mode = this.decisionMode()
    if (!this.decisionObs().trim()) { this.flash('Escribe una observación.'); return }
    if (mode === 'aplazar' && (!this.postponeDate() || !this.postponeTime())) { this.flash('Selecciona fecha y hora.'); return }
    if (mode === 'ajustes') this.store.decideEvent(e.id, 'devuelto', this.actor(), { comentario: this.decisionObs(), review: { observaciones: this.decisionObs() } })
    if (mode === 'rechazar') this.store.decideEvent(e.id, 'rechazado', this.actor(), { comentario: this.decisionObs(), review: { observaciones: this.decisionObs() } })
    if (mode === 'aplazar') this.store.decideEvent(e.id, 'priorizado_otro_periodo', this.actor(), { comentario: this.decisionObs(), review: { observaciones: this.decisionObs(), fechaConfirmada: this.postponeDate() } })
    this.flash(mode === 'ajustes' ? 'Solicitud de ajustes enviada.' : mode === 'rechazar' ? 'Evento rechazado.' : `Evento aplazado para ${this.postponeDate()} ${this.postponeTime()}.`)
    this.decisionMode.set(null)
  }
  resubmit() { this.store.resubmitEvent(this.ev()!.id, this.actor()); this.flash('Evento enviado a revisión.') }
  cancelEvent() { if (!this.cancelObs().trim()) { this.flash('Escribe el motivo de cancelación.'); return } this.store.cancelEvent(this.ev()!.id, this.actor(), this.cancelObs()); this.flash('Evento cancelado.') }
  private exportXls(filename: string, sheet: string, headers: string[], rows: any[][]) {
    const esc = (v: any) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const xmlRows = [headers, ...rows].map((row) => `<Row>${row.map((v) => `<Cell><Data ss:Type="String">${esc(v)}</Data></Cell>`).join('')}</Row>`).join('')
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${esc(sheet)}"><Table>${xmlRows}</Table></Worksheet></Workbook>`
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href)
  }
  exportEnrollments() {
    const e = this.ev()!
    this.exportXls(`Inscritos_${e.id}.xls`, 'Inscritos', ['Nombre','Correo','Área','Cargo','Cruce','Aprobación','Cupo','Observaciones'], this.filteredEnrollments().map((x) => { const u = this.userOf(x); return [u.nombre || x.userId, u.correo || '', u.area || '', u.cargo || '', x.cruceDetectado ? 'CRUCE con ' + (x.eventoCruceNombre || 'otro evento') : 'No tiene cruce', x.approvalState || '', x.estadoCupo || '', x.approvalComment || x.motivoRechazo || ''] }))
  }
  exportCitations() {
    const e = this.ev()!
    const citations = this.store.state().citations.filter((x) => x.eventId === e.id)
    this.exportXls(`Citas_${e.id}.xls`, 'Citas', ['Persona','Correo','Fecha programada','Asunto','Estado','Lugar o enlace'], citations.map((x) => { const u = USERS[x.userId] || {} as any; return [u.nombre || x.userId, u.correo || '', x.fechaProgramada || e.fecha, x.asunto, x.estado, x.location || x.link || ''] }))
  }
  closeInscripciones() { this.store.setEventOperationalStatus(this.ev()!.id, 'inscripciones_cerradas', this.actor(), 'Cierre de inscripciones'); this.flash('Inscripciones cerradas.') }
  requestApproval() { if (!this.email().includes('@')) { this.flash('Ingresa el correo de la persona aprobadora.'); return } const e = this.ev()!; this.store.requestApproval(e.id, this.selected(), this.actor(), { approverType: 'aprobador_especifico', approvers: [this.email()], correosAprobadores: [this.email()], regla: 'todos', fechaLimite: e.review?.limiteCupos || '', instrucciones: 'Validar capacidad, cruces y disponibilidad.', recordatorios: true }); this.selected.set([]); this.email.set(''); this.flash('Solicitud enviada al correo indicado.') }
  approveSeats() { this.selected().forEach((x) => this.store.setSeat(x, 'aprobado', this.actor())); this.selected.set([]) }
  rejectSeats() { this.selected().forEach((x) => this.store.setSeat(x, 'rechazado', this.actor(), 'No cumple criterios del evento')); this.selected.set([]) }
  record(userId: string, estado: any, min: number) { this.store.recordAttendance(this.ev()!.id, userId, estado, this.actor(), min) }
  closeOk() { this.store.registerEventClosure(this.ev()!.id, this.actor(), 'satisfactorio', this.obs() || 'Evento ejecutado con éxito'); this.flash('Evento cerrado con éxito.') }
  closeBad() { this.store.registerEventClosure(this.ev()!.id, this.actor(), 'no_satisfactorio', this.obs() || 'Resultado no satisfactorio'); this.flash('Evento cerrado sin éxito.') }
}
