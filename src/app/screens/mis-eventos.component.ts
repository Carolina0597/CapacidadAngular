import { Component, computed } from '@angular/core'
import { CommonModule } from '@angular/common'
import { CardComponent } from '../ui/ui'
import { BandejaComponent, ExportButtonComponent, type BandejaTab } from './bandeja.component'
import { getEventLifecycle } from '../core/domain'
import { GcoStore, sel } from '../core/store'

@Component({
  selector: 'app-mis-eventos',
  standalone: true,
  imports: [CommonModule, CardComponent, BandejaComponent, ExportButtonComponent],
  template: `
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      <app-card class="p-4"><div class="text-xs">Todos mis eventos</div><b class="text-2xl">{{ own().length }}</b></app-card>
      <app-card class="p-4"><div class="text-xs">En revisión</div><b class="text-2xl">{{ byKey('en_revision') }}</b></app-card>
      <app-card class="p-4"><div class="text-xs">En inscripción</div><b class="text-2xl">{{ byKey('aprobado_en_inscripcion') }}</b></app-card>
      <app-card class="p-4"><div class="text-xs">Pendientes de cierre</div><b class="text-2xl">{{ byKey('aprobado_pendiente_cierre') }}</b></app-card>
    </div>
    <app-card class="p-5 mb-5" style="display:block">
      <div class="flex flex-col lg:flex-row lg:items-start gap-4"><div class="lg:w-60"><h3 class="font-extrabold">Cronología del evento</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Lee los estados de izquierda a derecha. Los estados excepcionales muestran la gestión que debe realizar el área promotora.</p></div><div class="flex-1 overflow-x-auto"><div class="flex min-w-[880px] items-start"><div *ngFor="let x of chronology; let last = last" class="flex flex-1 items-center"><div class="min-w-[118px] text-center"><span class="inline-flex w-8 h-8 rounded-full items-center justify-center text-xs font-extrabold" [style.background]="x.bg" [style.color]="x.fg">{{ x.n }}</span><div class="text-[11px] font-bold mt-2">{{ x.label }}</div><div class="text-[10px] mt-1" style="color:var(--gco-text-3)">{{ x.help }}</div></div><div *ngIf="!last" class="h-px flex-1 mx-2" style="background:var(--gco-border-strong)"></div></div></div></div></div>
      <div class="grid md:grid-cols-3 gap-3 mt-5"><div class="rounded-xl p-3" style="background:var(--gco-amber-soft)"><b class="text-sm">Devuelto para ajustes</b><p class="text-xs mt-1">Revisar observaciones, editar y reenviar a For+.</p></div><div class="rounded-xl p-3" style="background:var(--gco-red-soft)"><b class="text-sm">Rechazado</b><p class="text-xs mt-1">Consultar el motivo. El evento no continúa en el periodo.</p></div><div class="rounded-xl p-3" style="background:#f3e8ff;color:#6b21a8"><b class="text-sm">Aplazado</b><p class="text-xs mt-1">Revisar fecha, hora y comentarios propuestos; ajustar y reenviar.</p></div></div>
    </app-card>
    <app-card class="p-5 mb-5" style="display:block"><div class="flex justify-between gap-3"><div><h3 class="font-extrabold">Ejemplos de gestión por estado</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Cada tarjeta representa una pantalla y la acción que debe realizar el Área promotora. Esta sección muestra únicamente eventos creados por el Área promotora activa.</p></div></div><div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4"><div *ngFor="let x of stateExamples" class="rounded-xl border p-3"><div class="flex justify-between gap-2"><b class="text-sm">{{ x.state }}</b><span class="w-3 h-3 rounded-full" [style.background]="x.color"></span></div><div class="text-xs mt-2 font-semibold">{{ x.example }}</div><div class="text-[11px] mt-2" style="color:var(--gco-text-3)">{{ x.action }}</div></div></div></app-card>
    <app-bandeja [crumbs]="['Inicio','Mis eventos']" title="Mis eventos" sub="Consulta exclusivamente los eventos creados por tu Área promotora y abre el detalle para gestionar participantes, permisos, asistencia y cierre." [tabs]="tabs" [filter]="filter" [showClosureAction]="true">
      <app-export-button right></app-export-button>
    </app-bandeja>`,
})
export class MisEventosComponent {
  stateExamples = [
    { state:'Borrador', example:'Laboratorio de aprendizaje', action:'Completar y enviar a revisión.', color:'#94a3b8' },
    { state:'En revisión', example:'Taller crítico de riesgos', action:'Esperar decisión de For+.', color:'#3b82f6' },
    { state:'Requiere ajustes', example:'Conversatorio de cultura', action:'Editar observaciones y reenviar.', color:'#f59e0b' },
    { state:'Rechazado', example:'Taller de liderazgo consciente', action:'Consultar motivo; no continúa.', color:'#dc2626' },
    { state:'Aplazado', example:'Encuentro de comunidades', action:'Revisar nueva fecha y ajustar.', color:'#9333ea' },
    { state:'En inscripción', example:'Café con los que saben', action:'Gestionar inscritos y cupos.', color:'#16a34a' },
    { state:'Permisos de líderes', example:'Actualización de procesos', action:'Hacer seguimiento a aprobaciones.', color:'#0f766e' },
    { state:'Inscripciones cerradas', example:'Semana de hábitos saludables', action:'Esperar fecha de ejecución.', color:'#d4a017' },
    { state:'Confirmar asistencia', example:'Jornada de bienestar julio', action:'Cargar, reemplazar o completar asistencia.', color:'#f97316' },
    { state:'Cerrado', example:'Charla de seguridad digital', action:'Consultar resultado final.', color:'#15803d' },
    { state:'Cancelado', example:'Feria de servicios internos', action:'Consultar motivo y notificación.', color:'#64748b' },
  ]
  chronology = [
    { n: 1, label: 'Borrador', help: 'Completar información', bg: '#f1f5f9', fg: '#475569' },
    { n: 2, label: 'En revisión', help: 'Decisión de For+', bg: '#eaf2ff', fg: '#1d4ed8' },
    { n: 3, label: 'Aprobado', help: 'Preparar publicación', bg: '#e8f7ec', fg: '#247a35' },
    { n: 4, label: 'Inscripciones', help: 'Gestionar cupos', bg: '#e5f8f0', fg: '#087f5b' },
    { n: 5, label: 'Ejecución', help: 'Realizar el evento', bg: '#edf6ff', fg: '#1761ad' },
    { n: 6, label: 'Cierre', help: 'Registrar asistencia', bg: '#fff0e5', fg: '#c35b13' },
    { n: 7, label: 'Cerrado', help: 'Consulta final', bg: '#e9f7ef', fg: '#1f7a3f' },
  ]
  constructor(private store: GcoStore) {}
  private count = (id: string) => this.store.state().attendance.filter((a) => a.eventId === id).length
  private userId = computed(() => sel.user(this.store.state()).id)
  filter = (e: any) => e.createdBy === this.store.state().session.userId
  own = computed(() => this.store.state().events.filter((e) => e.createdBy === this.userId()))
  byKey(k: string) { return this.own().filter((e) => getEventLifecycle(e, this.count(e.id)).key === k).length }
  tabs: BandejaTab[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'borradores', label: 'Borradores', match: (e) => getEventLifecycle(e, this.count(e.id)).key === 'borrador' },
    { key: 'revision', label: 'En revisión', match: (e) => getEventLifecycle(e, this.count(e.id)).key === 'en_revision' },
    { key: 'ajustes', label: 'Requieren ajustes', match: (e) => getEventLifecycle(e, this.count(e.id)).key === 'requiere_ajustes' },
    { key: 'aprobados', label: 'Aprobados en gestión', match: (e) => getEventLifecycle(e, this.count(e.id)).principal === 'Aprobado' },
    { key: 'finalizados', label: 'Finalizados', match: (e) => getEventLifecycle(e, this.count(e.id)).principal === 'Finalizado' },
    { key: 'no-continuan', label: 'No continúan', match: (e) => ['rechazado', 'aplazado', 'cancelado'].includes(getEventLifecycle(e, this.count(e.id)).key) },
  ]
}
