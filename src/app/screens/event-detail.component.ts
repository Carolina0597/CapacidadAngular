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
    <div class="overflow-x-auto"><table class="w-full text-xs"><thead><tr style="background:var(--gco-surface-2)"><th *ngIf="!readonly" class="p-3"></th><th class="text-left p-3" *ngFor="let x of ['Persona','Cargo','Área','Capacidad','Cruce','Aprobadores','Pendientes','Aprobados','Rechazados','Observaciones','Cupo']">{{ x }}</th></tr></thead>
    <tbody><tr *ngFor="let en of rows" class="border-t">
      <td *ngIf="!readonly" class="p-3"><input type="checkbox" [checked]="selected.includes(en.id)" (change)="onToggle(en.id, $any($event.target).checked)" /></td>
      <td class="p-3"><div class="flex items-center gap-2"><img [src]="user(en).foto || '/placeholder-user.jpg'" class="w-8 h-8 rounded-full object-cover" /><div><b>{{ user(en).nombre || en.userId }}</b><div class="text-[10px]" style="color:var(--gco-text-3)">{{ user(en).correo }}</div></div></div></td>
      <td class="p-3 font-semibold">{{ user(en).cargo || '—' }}</td>
      <td class="p-3">{{ user(en).area }}</td>
      <td class="p-3">{{ en.capacidadAntes }} → {{ en.capacidadProyectada }} h</td>
      <td class="p-3"><span *ngIf="!en.cruceDetectado" class="inline-flex rounded-full px-2.5 py-1 font-extrabold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">No tiene cruce</span><span *ngIf="en.cruceDetectado" class="inline-flex flex-col rounded-lg px-2.5 py-1.5 font-extrabold" style="background:var(--gco-red-soft);color:var(--gco-red)"><span>CRUCE</span><span class="text-[10px] font-semibold normal-case">Con {{ en.eventoCruceNombre || 'otro evento de la agenda' }}</span></span></td>
      <td class="p-3"><b>{{ en.approvalStats?.total || 0 }}</b><div class="text-[10px] mt-1" style="color:var(--gco-text-3)">{{ en.approvalStats?.approverNames || 'Sin solicitud' }}</div></td>
      <td class="p-3"><span class="rounded-full px-2 py-1 font-bold" style="background:var(--gco-amber-soft);color:#92400e">{{ en.approvalStats?.pending || 0 }}</span></td>
      <td class="p-3"><span class="rounded-full px-2 py-1 font-bold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">{{ en.approvalStats?.approved || 0 }}</span></td>
      <td class="p-3"><span class="rounded-full px-2 py-1 font-bold" style="background:var(--gco-red-soft);color:var(--gco-red)">{{ en.approvalStats?.rejected || 0 }}</span></td>
      <td class="p-3"><div *ngFor="let r of en.approvalStats?.responses" class="mb-1"><b>{{ r.name }}:</b> {{ r.decision }}<span *ngIf="r.observation"> · {{ r.observation }}</span></div><span *ngIf="!en.approvalStats?.responses?.length">{{ en.motivoRechazo || '—' }}</span></td>
      <td class="p-3">{{ en.estadoCupo }}</td>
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

      <!-- Área promotora: gestión visible de la pieza desde el detalle del evento -->
      <app-card *ngIf="isProm() && canManageEventPiece()" class="p-5 mb-4" style="display:block;border:2px solid #2563eb">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="text-xs font-extrabold uppercase" style="color:#2563eb">Acción del Área Promotora</div>
            <h3 class="font-extrabold text-lg mt-1">Cargar pieza gráfica del evento</h3>
            <p class="text-sm mt-1" style="color:var(--gco-text-2)">Esta opción está disponible desde <b>Mis eventos</b> mientras el evento esté en borrador, revisión, ajustes o aprobado por el Comité.</p>
            <div class="mt-3 inline-flex rounded-full px-3 py-1 text-xs font-extrabold" [style.background]="$any(ev.model)?.piezaEvento ? 'var(--gco-green-soft)' : 'var(--gco-amber-soft)'" [style.color]="$any(ev.model)?.piezaEvento ? 'var(--gco-green-dark)' : '#92400e'">
              {{ $any(ev.model)?.piezaEvento ? 'Pieza cargada: ' + $any(ev.model).piezaEvento.nombre : 'Pieza pendiente de cargar' }}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex items-center gap-2 px-5 py-3 rounded-lg cursor-pointer text-sm font-extrabold text-white" style="background:#2563eb">
              <app-icon name="upload" [size]="16"></app-icon>
              {{ $any(ev.model)?.piezaEvento ? 'Reemplazar imagen' : 'Subir imagen del evento' }}
              <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden" (change)="uploadEventPiece($event)" />
            </label>
            <app-btn-soft *ngIf="$any(ev.model)?.piezaEvento" (clicked)="removeEventPiece()">Eliminar pieza</app-btn-soft>
          </div>
        </div>
        <img *ngIf="$any(ev.model)?.piezaEvento?.urlTemporal" [src]="$any(ev.model).piezaEvento.urlTemporal" alt="Vista previa de la pieza" class="mt-4 w-full max-h-72 object-contain rounded-xl border" />
      </app-card>

      <!-- Área promotora: consulta integral de evento finalizado -->
      <div *ngIf="isProm() && ['finalizado_satisfactorio','finalizado_no_satisfactorio'].includes(life().key)" class="space-y-4">
        <app-card class="p-6" style="display:block">
          <div class="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div><h2 class="text-xl font-extrabold">Resumen completo del evento</h2><p class="text-sm mt-1" style="color:var(--gco-text-2)">Consulta la programación, el público convocado, la asistencia registrada y el resultado final del cierre.</p></div>
            <span class="inline-flex rounded-full px-3 py-1 text-xs font-extrabold" [style.background]="life().key==='finalizado_satisfactorio'?'var(--gco-green-soft)':'var(--gco-amber-soft)'" [style.color]="life().key==='finalizado_satisfactorio'?'var(--gco-green-dark)':'#92400e'">{{ life().subestado }}</span>
          </div>
          <app-event-info [ev]="ev"></app-event-info>
        </app-card>

        <app-card class="p-6" style="display:block">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h3 class="font-extrabold text-lg">Programación realizada</h3><p class="text-sm mt-1" style="color:var(--gco-text-2)">Fechas, horarios, modalidad y lugar definidos para el evento.</p></div><span class="text-xs font-bold rounded-full px-3 py-1" style="background:var(--gco-blue-soft);color:var(--gco-blue)">{{ finalSessions().length }} sesión(es)</span></div>
          <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            <div *ngFor="let ses of finalSessions(); let i=index" class="rounded-xl border p-4">
              <div class="font-extrabold">{{ ses.nombre || ('Sesión ' + (i + 1)) }}</div>
              <div class="grid grid-cols-2 gap-3 mt-3 text-sm"><div><span class="text-xs" style="color:var(--gco-text-3)">Fecha</span><div class="font-semibold mt-0.5">{{ ses.fecha || ev.fecha }}</div></div><div><span class="text-xs" style="color:var(--gco-text-3)">Horario</span><div class="font-semibold mt-0.5">{{ sessionTime(ses) }}</div></div><div><span class="text-xs" style="color:var(--gco-text-3)">Modalidad</span><div class="font-semibold mt-0.5">{{ ses.modalidad || $any(ev.model)?.modalidad || '—' }}</div></div><div><span class="text-xs" style="color:var(--gco-text-3)">Lugar / plataforma</span><div class="font-semibold mt-0.5">{{ ses.lugar || ses.enlace || $any(ev.model)?.lugar || '—' }}</div></div></div>
            </div>
          </div>
        </app-card>

        <div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <app-card class="p-5" style="display:block"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Personas invitadas</div><div class="text-3xl font-extrabold mt-2">{{ closureMetrics().invited }}</div><div class="text-xs mt-2" style="color:var(--gco-text-2)">Convocadas desde planeación e inscripción.</div></app-card>
          <app-card class="p-5" style="display:block"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Asistentes registrados</div><div class="text-3xl font-extrabold mt-2">{{ closureMetrics().attended }}</div><div class="text-xs mt-2" style="color:var(--gco-text-2)">Incluye registros agregados durante la ejecución.</div></app-card>
          <app-card class="p-5" style="display:block"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Cumplimiento de asistencia</div><div class="text-3xl font-extrabold mt-2">{{ closureMetrics().attendanceRate }}%</div><div class="text-xs mt-2" style="color:var(--gco-text-2)">Asistentes ÷ personas invitadas.</div></app-card>
          <app-card class="p-5" style="display:block"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Ocupación de cupos</div><div class="text-3xl font-extrabold mt-2">{{ closureMetrics().occupancyRate }}%</div><div class="text-xs mt-2" [style.color]="closureMetrics().occupancyRate>100?'var(--gco-red)':'var(--gco-text-2)'">{{ closureMetrics().capacityReading }}</div></app-card>
        </div>

        <app-card class="p-6" style="display:block">
          <div class="grid lg:grid-cols-2 gap-6">
            <div><div class="flex items-center justify-between gap-3 mb-3"><div><h3 class="font-extrabold">Personas invitadas</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Lista definida durante la planeación o inscripción.</p></div><span class="text-xs font-bold">{{ finalInvitees().length }} persona(s)</span></div>
              <div class="rounded-xl border divide-y max-h-80 overflow-auto"><div *ngFor="let person of finalInvitees()" class="p-3 flex items-center justify-between gap-3"><div class="flex items-center gap-3"><img [src]="person.foto || '/placeholder-user.jpg'" class="w-9 h-9 rounded-full object-cover" /><div><div class="font-bold text-sm">{{ person.nombre }}</div><div class="text-xs" style="color:var(--gco-text-3)">{{ person.correo }} · {{ person.area }}</div></div></div><span class="text-[10px] rounded-full px-2 py-1 font-bold" style="background:var(--gco-blue-soft);color:var(--gco-blue)">Invitada</span></div><div *ngIf="!finalInvitees().length" class="p-8 text-center text-sm">No hay personas invitadas registradas.</div></div>
            </div>
            <div><div class="flex items-center justify-between gap-3 mb-3"><div><h3 class="font-extrabold">Asistencia final</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Resultado cargado para cada persona.</p></div><span class="text-xs font-bold">{{ closureMetrics().attended }} asistentes</span></div>
              <div class="rounded-xl border divide-y max-h-80 overflow-auto"><div *ngFor="let row of finalAttendanceRows()" class="p-3 flex items-center justify-between gap-3"><div class="flex items-center gap-3"><img [src]="row.person.foto || '/placeholder-user.jpg'" class="w-9 h-9 rounded-full object-cover" /><div><div class="font-bold text-sm">{{ row.person.nombre }}</div><div class="text-xs" style="color:var(--gco-text-3)">{{ row.person.correo }} · {{ row.minutes }} min</div></div></div><span class="text-[10px] rounded-full px-2 py-1 font-extrabold" [style.background]="row.attended?'var(--gco-green-soft)':'var(--gco-red-soft)'" [style.color]="row.attended?'var(--gco-green-dark)':'var(--gco-red)'">{{ row.attended ? 'Asistió' : 'No asistió' }}</span></div><div *ngIf="!finalAttendanceRows().length" class="p-8 text-center text-sm">No hay asistencia registrada.</div></div>
            </div>
          </div>
        </app-card>

        <app-card class="p-6" style="display:block">
          <div class="flex flex-wrap items-start justify-between gap-4"><div><h3 class="font-extrabold text-lg">Resultado del cierre</h3><p class="text-sm mt-1" style="color:var(--gco-text-2)">Información registrada por el Área promotora al finalizar el evento.</p></div><span class="rounded-full px-3 py-1 text-xs font-extrabold" [style.background]="life().key==='finalizado_satisfactorio'?'var(--gco-green-soft)':'var(--gco-amber-soft)'">{{ closureLabel() }}</span></div>
          <div class="grid md:grid-cols-3 gap-3 mt-5"><div class="rounded-xl p-4" style="background:var(--gco-surface-2)"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Fecha de cierre</div><div class="font-semibold mt-1">{{ closureDate() }}</div></div><div class="rounded-xl p-4" style="background:var(--gco-surface-2)"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Registrado por</div><div class="font-semibold mt-1">{{ closureOwner() }}</div></div><div class="rounded-xl p-4" style="background:var(--gco-surface-2)"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Balance de convocatoria</div><div class="font-semibold mt-1">{{ closureMetrics().attendanceReading }}</div></div></div>
          <div class="rounded-xl border p-4 mt-4"><div class="text-xs font-bold" style="color:var(--gco-text-3)">Observaciones finales</div><p class="text-sm mt-2 leading-6">{{ ev.cierre?.comentario || 'Sin observaciones registradas.' }}</p></div>
        </app-card>
      </div>

      <div *ngIf="isProm() && displayEnrollments().length && !['finalizado_satisfactorio','finalizado_no_satisfactorio'].includes(life().key)" class="flex flex-wrap justify-end gap-2 mb-4"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar personas inscritas en Excel</app-btn-soft></div>

      <details *ngIf="isProm() && !['finalizado_satisfactorio','finalizado_no_satisfactorio','cancelado'].includes(life().key)" class="mb-4">
        <summary class="cursor-pointer inline-flex items-center gap-2 text-sm font-bold text-red-700"><app-icon name="calendar-x-2" [size]="16"></app-icon>Cancelar evento</summary>
        <app-card class="p-4 mt-2" style="display:block"><app-text-area [value]="cancelObs()" (valueChange)="cancelObs.set($event)" placeholder="Motivo y observaciones de cancelación"></app-text-area><app-btn-soft (clicked)="cancelEvent()">Confirmar cancelación</app-btn-soft></app-card>
      </details>

      <!-- For+ en revisión -->
      <app-card *ngIf="isFor() && life().key === 'en_revision'" class="p-6" style="display:block">
        <app-event-info [ev]="ev"></app-event-info>
        <div *ngIf="ev.cruce" class="mt-5 rounded-2xl p-5" style="background:var(--gco-red-soft);border:1px solid #fecaca;color:var(--gco-red)">
          <div class="flex gap-3"><app-icon name="alert-triangle" [size]="22"></app-icon><div><b class="text-base">Alerta principal: el evento presenta cruce de programación</b><p class="text-sm mt-1">Antes de aprobar, valida el conflicto con el evento <b>{{ conflictEvent().nombre }}</b>.</p></div></div>
          <div class="grid sm:grid-cols-4 gap-2 mt-4 text-xs"><div class="bg-white rounded-lg p-3"><b>Evento en conflicto</b><div class="mt-1">{{ conflictEvent().nombre }}</div></div><div class="bg-white rounded-lg p-3"><b>Fecha</b><div class="mt-1">{{ conflictEvent().fecha }}</div></div><div class="bg-white rounded-lg p-3"><b>Horario</b><div class="mt-1">{{ conflictEvent().hora }}</div></div><div class="bg-white rounded-lg p-3"><b>Tipo de participación</b><div class="mt-1">{{ conflictEvent().tipo }}</div></div></div>
          <p class="text-xs mt-3">Personas afectadas: {{ conflictEvent().personas }}. Revisa si el evento debe ajustarse, aplazarse o rechazarse.</p>
        </div>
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

      <!-- Área promotora: aprobado por Comité, pendiente de publicación -->
      <app-card *ngIf="isProm() && life().key === 'aprobado_publicado' && ['aprobado','aprobado_condicionado'].includes(ev.estado)" class="p-6 mb-4" style="display:block">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="text-xs font-extrabold uppercase" style="color:var(--gco-green-dark)">Decisión del Comité registrada</div><h3 class="font-extrabold text-lg mt-1">Evento aprobado y pendiente de publicación</h3>
            <p class="text-sm mt-1" style="color:var(--gco-text-2)">El Área Promotora debe publicar el evento para hacerlo visible a los colaboradores y habilitar la gestión de inscripción o participación.</p>
            <div class="mt-3 inline-flex rounded-full px-3 py-1 text-xs font-extrabold" [style.background]="$any(ev.model)?.piezaEvento ? 'var(--gco-green-soft)' : 'var(--gco-amber-soft)'" [style.color]="$any(ev.model)?.piezaEvento ? 'var(--gco-green-dark)' : '#92400e'">
              {{ $any(ev.model)?.piezaEvento ? 'Pieza gráfica lista para publicar' : 'No se puede publicar: falta la pieza gráfica' }}
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <app-btn [disabled]="!$any(ev.model)?.piezaEvento" (clicked)="publishEvent()">Publicar evento</app-btn><div *ngIf="!$any(ev.model)?.piezaEvento" class="text-xs font-bold mt-2" style="color:var(--gco-red)">Debes subir la imagen del evento para habilitar la publicación.</div>
          </div>
        </div>
      </app-card>

      <!-- Área promotora: en inscripción -->
      <app-card *ngIf="isProm() && life().key === 'aprobado_en_inscripcion'" class="p-6" style="display:block">
        <div class="flex flex-wrap justify-between gap-3 mb-5"><div><h3 class="font-extrabold">Personas inscritas</h3><p class="text-sm">Aprueba cupos, rechaza o solicita aprobación simultánea a uno o varios líderes del Directorio Activo.</p></div><div class="flex flex-wrap gap-2"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar inscritos en Excel</app-btn-soft><app-btn-soft (clicked)="closeInscripciones()">Cerrar inscripciones</app-btn-soft></div></div>
        <div class="grid sm:grid-cols-2 gap-3 mb-4">
          <div><label class="text-xs font-bold">Filtrar por área</label><select class="in" [value]="areaFilter()" (change)="areaFilter.set($any($event.target).value)"><option value="todas">Todas las áreas</option><option *ngFor="let x of enrollmentAreas()" [value]="x">{{ x }}</option></select></div>
          <div><label class="text-xs font-bold">Filtrar por cargo</label><select class="in" [value]="cargoFilter()" (change)="cargoFilter.set($any($event.target).value)"><option value="todos">Todos los cargos</option><option *ngFor="let x of enrollmentCargos()" [value]="x">{{ x }}</option></select></div>
        </div>
        <div class="space-y-2 mb-4" *ngIf="selected().length > 0"><div class="grid lg:grid-cols-[minmax(320px,1fr)_auto_auto] gap-2 items-start"><div><label class="text-xs font-bold">Líderes o aprobadores del Directorio Activo</label><select multiple class="in min-h-28" (change)="setSelectedApprovers($event)"><option *ngFor="let u of approverDirectory()" [value]="u.correo" [selected]="selectedApprovers().includes(u.correo)">{{ u.nombre }} · {{ u.cargo }} · {{ u.correo }}</option></select><div class="text-[10px] mt-1" style="color:var(--gco-text-3)">Selección múltiple: Ctrl en Windows o Cmd en Mac.</div></div><app-btn-soft icon="mail" (clicked)="requestApproval()">Enviar simultáneamente</app-btn-soft><app-btn (clicked)="approveSeats()">Aceptar en el evento</app-btn></div><div class="flex flex-wrap gap-2"><input [value]="rejectionReason()" (input)="rejectionReason.set($any($event.target).value)" placeholder="Motivo del rechazo o indicación para reagendar" class="px-3 py-2 rounded-lg text-sm border min-w-96" /><app-btn-soft (clicked)="rejectSeats()">Rechazar inscripción</app-btn-soft></div></div>
        <app-people-table [rows]="filteredEnrollments()" [selected]="selected()" [onToggleFn]="toggleSel"></app-people-table>
      </app-card>

      <!-- Área promotora: inscripciones cerradas / pendiente ejecución -->
      <div *ngIf="isProm() && ['aprobado_inscripciones_cerradas','aprobado_pendiente_ejecucion'].includes(life().key)" class="space-y-4">
        <app-card class="p-6" style="display:block"><app-event-info [ev]="ev"></app-event-info></app-card>
        <app-card *ngIf="$any(ev.model)?.requiereInscripcion === false && approvals().length" class="p-6" style="display:block">
          <div class="flex flex-wrap justify-between gap-3"><div><h3 class="font-extrabold">Seguimiento de permisos de líderes</h3><p class="text-sm mt-1">Evento sin inscripción. Consulta qué grupos ya fueron aprobados y cuáles requieren gestión.</p></div><div class="flex gap-2 text-xs"><span class="rounded-full px-3 py-1" style="background:var(--gco-green-soft)">Aprobadores: {{ approvalSummary().totalApprovers }}</span><span class="rounded-full px-3 py-1" style="background:var(--gco-green-soft)">Respondieron: {{ approvalSummary().answered }}</span><span class="rounded-full px-3 py-1" style="background:var(--gco-amber-soft)">Pendientes: {{ approvalSummary().pendingApprovers }}</span><span class="rounded-full px-3 py-1" style="background:var(--gco-red-soft)">Rechazadas: {{ approvalSummary().rejected }}</span></div></div>
          <div class="grid md:grid-cols-2 gap-3 mt-4"><div *ngFor="let a of approvals()" class="rounded-xl border p-4"><div class="flex justify-between gap-2"><b>{{ a.instrucciones || 'Grupo de invitados' }}</b><span class="text-xs font-bold">{{ a.estado }}</span></div><div class="text-xs mt-2">{{ a.userIds.length }} persona(s) · {{ a.correosAprobadores.length }} aprobador(es): {{ a.correosAprobadores.join(', ') }}</div><div *ngIf="a.respuestas?.length" class="text-xs mt-2" style="color:var(--gco-text-2)">{{ a.respuestas[a.respuestas.length-1].observacion }}</div></div></div>
        </app-card>
        <app-card class="p-6" style="display:block"><div class="flex flex-wrap justify-between gap-3 mb-3"><h3 class="font-extrabold">Participantes aprobados</h3><div class="flex flex-wrap gap-2"><app-btn-soft icon="download" (clicked)="exportEnrollments()">Descargar inscritos en Excel</app-btn-soft></div></div><app-people-table [rows]="approved()" [readonly]="true"></app-people-table><h3 class="font-extrabold mt-6 mb-3">Personas rechazadas</h3><app-people-table [rows]="rejected()" [readonly]="true"></app-people-table><div class="mt-5 rounded-xl p-4" style="background:var(--gco-blue-soft)">Inscripciones cerradas. El evento está pendiente de la fecha de ejecución.</div></app-card>
      </div>

      <!-- Área promotora: asistencia / cierre -->
      <app-card *ngIf="isProm() && ['aprobado_pendiente_asistencia','aprobado_pendiente_cierre'].includes(life().key)" class="p-6" style="display:block">
        <div class="flex flex-wrap items-start justify-between gap-3"><div><h3 class="font-extrabold">Ejecución y asistencia por sesión</h3><p class="text-sm mt-1">La lista se precarga con las personas aprobadas o definidas desde el formulario. Puedes gestionarla manualmente, complementar la lista con un Excel o agregar personas desde el Directorio Activo.</p></div><div class="flex flex-wrap items-end gap-2"><label class="block min-w-[230px]"><span class="block text-[11px] font-bold mb-1">Sesión</span><select class="in" [value]="selectedAttendanceSession()" (change)="attendanceSession.set($any($event.target).value)"><option *ngFor="let ses of finalSessions()" [value]="sessionKey(ses)">{{ ses.nombre || 'Sesión' }} · {{ ses.fecha }}</option></select></label><span class="rounded-full px-3 py-1 text-xs font-bold" [style.background]="confirmationEnabled() ? 'var(--gco-green-soft)' : 'var(--gco-surface-2)'">{{ confirmationEnabled() ? 'Confirmación habilitada' : 'Confirmación deshabilitada' }}</span><app-btn-soft (clicked)="toggleConfirmation()">{{ confirmationEnabled() ? 'Deshabilitar confirmación' : 'Habilitar confirmación' }}</app-btn-soft></div></div>
        <div class="grid lg:grid-cols-3 gap-3 my-5">
          <div class="rounded-xl border p-4"><b class="text-sm">1. Descargar plantilla</b><p class="text-xs mt-1 mb-3">Incluye como mínimo la columna <b>Correo</b>.</p><app-btn-soft icon="download" (clicked)="downloadAttendanceTemplate()">Descargar plantilla Excel</app-btn-soft></div>
          <div class="rounded-xl border p-4"><b class="text-sm">2. Complementar asistencia con Excel</b><p class="text-xs mt-1 mb-3">El sistema conserva las personas precargadas, identifica los correos existentes y agrega únicamente personas nuevas.</p><input type="file" accept=".xlsx,.xls,.csv" class="text-xs w-full" (change)="uploadAttendance($event)" /><div *ngIf="attendanceFile()" class="mt-2 text-xs font-bold">Archivo cargado: {{ attendanceFile() }}</div></div>
          <div class="rounded-xl border p-4"><b class="text-sm">3. Agregar desde Directorio Activo</b><select class="in mt-3" [value]="directoryUser()" (change)="directoryUser.set($any($event.target).value)"><option value="">Selecciona una persona</option><option *ngFor="let u of directoryUsers()" [value]="u.id">{{ u.nombre }} · {{ u.correo }}</option></select><button type="button" class="mt-2 px-3 py-2 rounded-lg text-sm font-bold border" (click)="addDirectoryUser()">Agregar persona</button></div>
        </div>
        <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="text-left p-3">Persona</th><th class="text-left p-3">Correo</th><th class="text-left p-3">Estado</th><th class="text-left p-3">Registrar</th></tr></thead>
        <tbody><tr *ngFor="let en of attendanceRows()" class="border-t"><td class="p-3"><div class="flex items-center gap-2"><img [src]="userOf(en).foto || '/placeholder-user.jpg'" class="w-8 h-8 rounded-full" /><b>{{ userOf(en).nombre || en.userId }}</b></div></td><td class="p-3">{{ userOf(en).correo }}</td><td class="p-3"><div>{{ attOf(en.userId)?.estado || 'Pendiente' }}</div><span class="inline-flex rounded-full px-2 py-0.5 text-[10px] mt-1" [style.background]="en.origin==='ejecucion'?'var(--gco-blue-soft)':'var(--gco-green-soft)'">{{ en.origin==='ejecucion' ? 'Agregada durante la ejecución' : 'Precargada desde planeación' }}</span></td>
          <td class="p-3"><div class="flex flex-wrap gap-2"><span *ngIf="attOf(en.userId)?.estado === 'asistio'" class="px-2 py-1 rounded-lg text-[10px] font-bold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">Confirmó asistencia</span><span *ngIf="attOf(en.userId)?.estado !== 'asistio'" class="px-2 py-1 rounded-lg text-[10px] font-bold" style="background:var(--gco-amber-soft);color:var(--gco-amber-dark)">Pendiente</span><button *ngIf="attOf(en.userId)?.estado !== 'asistio'" class="px-2 py-1 rounded-lg text-[10px] font-bold border" (click)="record(en.userId, 'asistio', 0)">Confirmar manualmente</button></div></td></tr></tbody></table></div>
        <div class="mt-4 rounded-xl p-4" style="background:var(--gco-amber-soft)"><b class="text-sm">Cierre de confirmación</b><p class="text-xs mt-1">Al cerrar el espacio, las personas que continúen pendientes se registrarán como no asistentes.</p><app-btn-soft class="mt-3" (clicked)="closeConfirmation()">Cerrar confirmación de asistencia</app-btn-soft></div>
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
  selectedApprovers = signal<string[]>([])
  rejectionReason = signal('')
  obs = signal('')
  cancelObs = signal('')
  decisionMode = signal<'ajustes' | 'rechazar' | 'aplazar' | null>(null)
  decisionObs = signal('')
  postponeDate = signal('')
  postponeTime = signal('')
  areaFilter = signal('todas')
  cargoFilter = signal('todos')
  attendanceFile = signal('')
  directoryUser = signal('')
  attendanceSession = signal('')

  private id = signal('')
  constructor(private store: GcoStore, route: ActivatedRoute) { route.paramMap.subscribe((p) => this.id.set(p.get('id') || '')) }

  ev = computed(() => this.store.state().events.find((e) => e.id === this.id()))
  private role = computed(() => this.store.state().session.role)
  actor = computed(() => this.store.state().session.userId)
  private attendance = computed(() => this.store.state().attendance.filter((x) => x.eventId === this.id()))
  approvals = computed(() => this.store.state().approvals.filter((x) => x.eventId === this.id()))
  private enrollments = computed(() => this.store.state().enrollments.filter((x) => x.eventId === this.id()))
  life = computed(() => { const e = this.ev(); return e ? getEventLifecycle(e, this.attendance().length) : ({ key: '', principal: '', subestado: '', nextAction: '' } as any) })
  isFor = computed(() => this.role() === 'for_plus')
  isProm = computed(() => this.role() === 'area_promotora')
  approverDirectory = computed(() => Object.values(USERS).filter((u:any) => u.roles?.includes('lider') || u.permisos?.includes('Responder aprobaciones')))
  displayEnrollments = computed(() => this.enrollments().map((en) => {
    const requests = this.approvals().filter((a) => a.enrollmentIds.includes(en.id))
    const approvers = [...new Set(requests.flatMap((a) => a.correosAprobadores || a.approvers || []))]
    const responses = requests.flatMap((a) => a.respuestas || [])
    const answered = new Set(responses.map((r:any) => r.approver))
    const approved = responses.filter((r:any) => r.decision === 'aprobada').length
    const rejected = responses.filter((r:any) => r.decision === 'rechazada' || r.decision === 'reprogramada').length
    const names = approvers.map((correo) => (Object.values(USERS).find((u:any) => u.correo === correo) as any)?.nombre || correo)
    return { ...en, approvalStats: { total: approvers.length, pending: Math.max(0, approvers.length - answered.size), approved, rejected, approverNames: names.join(', '), responses: responses.map((r:any) => ({ name: (Object.values(USERS).find((u:any) => u.correo === r.approver) as any)?.nombre || r.approver, decision: r.decision === 'reprogramada' ? 'Rechazó y propuso nueva fecha' : r.decision === 'aprobada' ? 'Aprobó' : 'Rechazó', observation: r.observacion || (r.nuevaFecha ? `Propone ${r.nuevaFecha} ${r.nuevaHora || ''}` : '') })) } }
  }))
  enrollmentAreas = computed(() => [...new Set(this.displayEnrollments().map((x) => this.userOf(x).area).filter(Boolean))].sort())
  enrollmentCargos = computed(() => [...new Set(this.displayEnrollments().map((x) => this.userOf(x).cargo).filter(Boolean))].sort())
  filteredEnrollments = computed(() => this.displayEnrollments().filter((x) => (this.areaFilter() === 'todas' || this.userOf(x).area === this.areaFilter()) && (this.cargoFilter() === 'todos' || this.userOf(x).cargo === this.cargoFilter())))
  approved = computed(() => this.displayEnrollments().filter((x) => x.estadoCupo === 'aprobado'))
  attendanceRows = computed(() => { const base=this.approved().map((x:any)=>({...x,origin:'planeacion'})); const ids=new Set(base.map((x:any)=>x.userId)); const added=this.attendance().filter((a:any)=>!ids.has(a.userId)).map((a:any)=>({userId:a.userId,id:`extra-${a.userId}`,origin:'ejecucion'})); return [...base,...added] })
  rejected = computed(() => this.displayEnrollments().filter((x) => x.estadoCupo === 'rechazado' || x.approvalState === 'rechazada'))
  directoryUsers = computed(() => Object.values(USERS).filter((u:any) => !this.displayEnrollments().some((e:any) => e.userId === u.id)))
  approvalSummary = computed(() => { const all=this.approvals(); const totalApprovers=all.reduce((n:any,a:any)=>n+a.approvers.length,0); const answered=all.reduce((n:any,a:any)=>n+a.respuestas.length,0); return { approved: all.filter((a:any)=>a.estado==='aprobada').length, pending: all.filter((a:any)=>a.estado==='pendiente').length, rejected: all.filter((a:any)=>a.estado==='rechazada').length, totalApprovers, answered, pendingApprovers: Math.max(0,totalApprovers-answered) } })
  finalSessions = computed(() => {
    const e = this.ev(); if (!e) return []
    if (e.sesiones?.length) return e.sesiones
    return [{ nombre: 'Sesión principal', fecha: e.fecha, ini: String((e.model as any)?.horaInicio || '08:00'), fin: String((e.model as any)?.horaFin || '10:00'), modalidad: String((e.model as any)?.modalidad || 'Virtual'), lugar: String((e.model as any)?.lugar || 'Microsoft Teams') }]
  })
  finalInvitees = computed(() => {
    const ids = new Set<string>()
    this.displayEnrollments().forEach((x:any) => ids.add(x.userId))
    const modelIds = ((this.ev()?.model as any)?.invitadosIds || []) as string[]
    modelIds.forEach((id) => ids.add(id))
    return [...ids].map((id) => USERS[id]).filter(Boolean)
  })
  finalAttendanceRows = computed(() => this.attendance().map((a:any) => ({ person: USERS[a.userId] || { nombre: a.userId, correo: '', area: '', foto: '/placeholder-user.jpg' }, attended: a.estado === 'asistio', minutes: a.minutosAsistidos || 0, source: a.fuente })))
  closureMetrics = computed(() => {
    const e = this.ev(); const invited = this.finalInvitees().length || Number(e?.publicoObjetivo || 0)
    const attended = this.attendance().filter((a:any) => a.estado === 'asistio').length
    const seats = Number((e?.model as any)?.cuposTotales || e?.cupos || 0)
    const attendanceRate = invited ? Math.round(attended * 100 / invited) : 0
    const occupancyRate = seats ? Math.round(attended * 100 / seats) : 0
    const delta = attended - invited
    const attendanceReading = invited === 0 ? 'Sin invitados registrados' : delta === 0 ? 'Asistió la misma cantidad de personas invitadas' : delta > 0 ? `Asistieron ${delta} persona(s) más de las invitadas` : `Asistieron ${Math.abs(delta)} persona(s) menos de las invitadas`
    const capacityReading = !seats ? 'El evento no tenía cupos definidos' : attended > seats ? `Sobrecupo de ${attended - seats} persona(s)` : attended === seats ? 'Cupos utilizados al 100%' : `${seats - attended} cupo(s) disponibles al cierre`
    return { invited, attended, seats, attendanceRate, occupancyRate, attendanceReading, capacityReading }
  })
  conflictEvent = computed(() => ({ nombre: 'Reinducción SG-SST', fecha: this.ev()?.fecha || '2026-08-10', hora: '8:00 a. m. – 10:00 a. m.', tipo: 'Asistencia obligatoria', personas: 'Daniel Marín, Laura Roldán y Sandra Roldán' }))

  sessionTime(ses: any) { const ini = ses.ini || ses.horaInicio || '—'; const fin = ses.fin || ses.horaFin || '—'; return `${ini} – ${fin}` }
  closureLabel() { return this.ev()?.cierre?.resultado === 'satisfactorio' ? 'Cierre satisfactorio' : 'Cierre no satisfactorio' }
  closureDate() { const ts = this.ev()?.cierre?.registradoAt; if (!ts) return '—'; try { return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts)) } catch { return ts } }
  closureOwner() { const id = this.ev()?.cierre?.registradoPor || ''; return USERS[id]?.nombre || id || '—' }
  toggleSel = (id: string, checked: boolean) => this.selected.update((s) => (checked ? [...s, id] : s.filter((x) => x !== id)))
  userOf(en: any) { return USERS[en.userId] || {} }
  sessionKey = (s:any) => s.id || s.nombre || 'principal'
  selectedAttendanceSession = computed(() => this.attendanceSession() || (this.finalSessions()[0] ? this.sessionKey(this.finalSessions()[0]) : 'principal'))
  attOf(userId: string) { return this.attendance().find((a) => a.userId === userId && a.sessionId === this.selectedAttendanceSession()) }
  lastTraza(ev: GcoEvent) { return ev.traza.at(-1)?.comentario }
  private flash(x: string) { this.toast.set(x); setTimeout(() => this.toast.set(''), 2500) }
  setMode(m: 'ajustes' | 'rechazar' | 'aplazar') { this.decisionMode.set(m); this.decisionObs.set(''); if (m === 'aplazar') { this.postponeDate.set(''); this.postponeTime.set('') } }

  canManageEventPiece = computed(() => {
    const e = this.ev()
    return !!e && ['borrador','enviado','en_revision','ajustado','pendiente_priorizacion','devuelto','aprobado','aprobado_condicionado'].includes(e.estado)
  })
  uploadEventPiece(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { this.flash('Selecciona un archivo de imagen válido.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      this.store.updateEventPiece(this.ev()!.id, this.actor(), { id: `PIE-${Date.now()}`, nombre: file.name, tipo: file.type, tamano: file.size, urlTemporal: String(reader.result || ''), fechaCarga: new Date().toISOString(), cargadoPor: this.actor(), estadoValidacion: 'valido' })
      this.flash('Pieza gráfica guardada en el evento.')
    }
    reader.readAsDataURL(file)
    ;(event.target as HTMLInputElement).value = ''
  }
  removeEventPiece() { this.store.updateEventPiece(this.ev()!.id, this.actor(), null); this.flash('Pieza gráfica eliminada.') }
  publishEvent() {
    const e = this.ev()
    if (!e) return
    if (!(e.model as any)?.piezaEvento) { this.flash('Debes cargar la pieza gráfica antes de publicar.'); return }
    if (!['aprobado','aprobado_condicionado'].includes(e.estado)) { this.flash('El evento debe estar aprobado por el Comité antes de publicarse.'); return }
    this.store.setEventOperationalStatus(e.id, 'publicado', this.actor(), 'Publicado por el Área Promotora después de la aprobación del Comité')
    this.flash('Evento publicado correctamente.')
  }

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
    this.exportXls(`Inscritos_${e.id}.xls`, 'Inscritos', ['Nombre','Correo','Área','Cargo','Cruce','Total aprobadores','Pendientes','Aprobados','Rechazados','Observaciones','Cupo'], this.filteredEnrollments().map((x) => { const u = this.userOf(x); return [u.nombre || x.userId, u.correo || '', u.area || '', u.cargo || '', x.cruceDetectado ? 'CRUCE con ' + (x.eventoCruceNombre || 'otro evento') : 'No tiene cruce', x.approvalStats?.total || 0, x.approvalStats?.pending || 0, x.approvalStats?.approved || 0, x.approvalStats?.rejected || 0, (x.approvalStats?.responses || []).map((r:any) => `${r.name}: ${r.decision}${r.observation ? ' - ' + r.observation : ''}`).join(' | ') || x.motivoRechazo || '', x.estadoCupo || ''] }))
  }
  closeInscripciones() { this.store.setEventOperationalStatus(this.ev()!.id, 'inscripciones_cerradas', this.actor(), 'Cierre de inscripciones'); this.flash('Inscripciones cerradas.') }
  setSelectedApprovers(event: Event) { this.selectedApprovers.set(Array.from((event.target as HTMLSelectElement).selectedOptions).map((o) => o.value)) }
  requestApproval() { const emails=this.selectedApprovers(); if (!emails.length) { this.flash('Selecciona al menos un aprobador del Directorio Activo.'); return } const e = this.ev()!; this.store.requestApproval(e.id, this.selected(), this.actor(), { approverType: emails.length>1?'varios':'aprobador_especifico', approvers: emails, correosAprobadores: emails, regla: 'todos', fechaLimite: e.review?.limiteCupos || '', instrucciones: 'Validar capacidad, cruces y disponibilidad.', recordatorios: true }); this.selected.set([]); this.selectedApprovers.set([]); this.flash(`Solicitud enviada simultáneamente a ${emails.length} aprobador(es).`) }
  approveSeats() { this.selected().forEach((x) => this.store.setSeat(x, 'aprobado', this.actor())); this.selected.set([]) }
  rejectSeats() { const reason=this.rejectionReason().trim(); if(!reason){this.flash('Debes registrar el motivo del rechazo o la indicación de reagendamiento.');return} this.selected().forEach((x) => this.store.setSeat(x, 'rechazado', this.actor(), reason)); this.selected.set([]); this.rejectionReason.set('') }

  downloadAttendanceTemplate() { this.exportXls('Plantilla_asistencia.xls', 'Asistencia', ['Correo','Asistió (Sí/No)','Minutos asistidos','Observaciones'], [['persona@sistecredito.com','Sí','120','']]) }
  uploadAttendance(ev: Event) { const f=(ev.target as HTMLInputElement).files?.[0]; if(!f)return; this.attendanceFile.set(f.name); this.approved().forEach((x:any,i:number)=>this.store.recordAttendance(this.ev()!.id,x.userId,i%4===3?'no_asistio':'asistio',this.actor(),i%4===3?0:120)); const extra=Object.values(USERS).find((u:any)=>!this.approved().some((x:any)=>x.userId===u.id)); if(extra)this.store.recordAttendance(this.ev()!.id,(extra as any).id,'asistio',this.actor(),90); this.flash('Excel procesado: se conservaron las personas precargadas y solo se agregaron correos nuevos.') }
  addDirectoryUser() { const id=this.directoryUser(); if (!id) { this.flash('Selecciona una persona.'); return } this.store.addConfirmedAttendee(this.ev()!.id, id, this.actor()); this.directoryUser.set(''); this.flash('Persona agregada por el área promotora y registrada con asistencia confirmada.') }
  record(userId: string, estado: any, min: number) { this.store.recordAttendance(this.ev()!.id, userId, estado, this.actor(), min, this.selectedAttendanceSession()) }
  confirmationEnabled = computed(() => !!this.ev() && this.store.isAttendanceConfirmationOpen(this.ev()!.id, this.selectedAttendanceSession()))
  toggleConfirmation() { this.store.setAttendanceConfirmation(this.ev()!.id, !this.confirmationEnabled(), this.actor(), this.selectedAttendanceSession()); this.flash(this.confirmationEnabled() ? 'Confirmación de la sesión habilitada.' : 'Confirmación de la sesión deshabilitada.') }
  closeConfirmation() { this.store.finalizeAttendanceConfirmation(this.ev()!.id, this.actor(), this.selectedAttendanceSession()); this.flash('Confirmación de la sesión cerrada. Las personas pendientes se registraron como no asistentes.') }
  closeOk() { this.store.registerEventClosure(this.ev()!.id, this.actor(), 'satisfactorio', this.obs() || 'Evento ejecutado con éxito'); this.flash('Evento cerrado con éxito.') }
  closeBad() { this.store.registerEventClosure(this.ev()!.id, this.actor(), 'no_satisfactorio', this.obs() || 'Resultado no satisfactorio'); this.flash('Evento cerrado sin éxito.') }
}
