import { Component, computed } from '@angular/core'
import { CommonModule } from '@angular/common'
import { CardComponent } from '../ui/ui'
import { BandejaComponent, ExportButtonComponent, type BandejaTab } from './bandeja.component'
import { getEventLifecycle } from '../core/domain'
import { GcoStore } from '../core/store'

@Component({
  selector: 'app-gestion-eventos',
  standalone: true,
  imports: [CommonModule, CardComponent, BandejaComponent, ExportButtonComponent],
  template: `
    <div class="grid grid-cols-3 gap-3 mb-5">
      <app-card class="p-4"><div class="text-xs">Por decidir</div><b class="text-2xl">{{ decision() }}</b></app-card>
      <app-card class="p-4"><div class="text-xs">Aprobados en gestión</div><b class="text-2xl">{{ managing() }}</b></app-card>
      <app-card class="p-4"><div class="text-xs">Requieren cierre</div><b class="text-2xl">{{ closing() }}</b></app-card>
    </div>
    <app-bandeja [crumbs]="['Inicio','Gestión de eventos']" title="Gestión de eventos" sub="Revisa lo que requiere decisión y acompaña de forma clara el avance de los eventos aprobados." [tabs]="tabs">
      <app-export-button right></app-export-button>
    </app-bandeja>`,
})
export class GestionEventosComponent {
  constructor(private store: GcoStore) {}
  private count = (id: string) => this.store.state().attendance.filter((a) => a.eventId === id).length
  tabs: BandejaTab[] = [
    { key: 'decision', label: 'Requieren decisión', match: (e) => ['en_revision', 'requiere_ajustes'].includes(getEventLifecycle(e, this.count(e.id)).key) },
    { key: 'gestion', label: 'Aprobados en gestión', match: (e) => getEventLifecycle(e, this.count(e.id)).principal === 'Aprobado' },
    { key: 'finalizados', label: 'Finalizados', match: (e) => getEventLifecycle(e, this.count(e.id)).principal === 'Finalizado' },
    { key: 'no-continuan', label: 'No continúan', match: (e) => ['rechazado', 'aplazado', 'cancelado'].includes(getEventLifecycle(e, this.count(e.id)).key) },
    { key: 'todos', label: 'Todos' },
  ]
  private events = computed(() => this.store.state().events)
  decision = computed(() => this.events().filter((e) => ['en_revision', 'requiere_ajustes'].includes(getEventLifecycle(e, this.count(e.id)).key)).length)
  managing = computed(() => this.events().filter((e) => getEventLifecycle(e, this.count(e.id)).principal === 'Aprobado').length)
  closing = computed(() => this.events().filter((e) => ['aprobado_pendiente_asistencia', 'aprobado_pendiente_cierre'].includes(getEventLifecycle(e, this.count(e.id)).key)).length)
}
