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
    <app-bandeja [crumbs]="['Inicio','Mis eventos']" title="Mis eventos" sub="Consulta el avance de tus eventos y abre el detalle para gestionar participantes, citaciones, asistencia y cierre." [tabs]="tabs" [filter]="filter" [showClosureAction]="true">
      <app-export-button right></app-export-button>
    </app-bandeja>`,
})
export class MisEventosComponent {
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
