import { Component, Input, OnInit, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ActivatedRoute, RouterLink } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, BtnComponent, BtnSoftComponent } from '../ui/ui'
import { EventLifecycleComponent } from '../ui/event-lifecycle.component'
import { ACT, getEventLifecycle, type EventClosureResult, type GcoEvent, type EventStatus } from '../core/domain'
import { GcoStore } from '../core/store'

export interface BandejaTab { key: string; label: string; match?: (e: GcoEvent) => boolean }

const NEXT_ACTION: Partial<Record<EventStatus, string>> = {
  borrador: 'Continuar y enviar', en_revision: 'For+ debe tomar una decisión', devuelto: 'Ver observaciones y ajustar', rechazado: 'Ver observaciones', aprobado: 'Publicar o gestionar participantes', publicado: 'Gestionar publicación', inscripciones_abiertas: 'Gestionar inscripciones', inscripciones_cerradas: 'Gestionar participantes', citado: 'Esperar ejecución', pendiente_cierre: 'Registrar cierre', cerrado: 'Consultar cierre', reprogramado: 'Confirmar nueva fecha', cancelado: 'Consultar motivo',
}

@Component({
  selector: 'app-export-button',
  standalone: true,
  imports: [IconComponent],
  template: `<button type="button" class="fx inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2.5 text-sm font-semibold" style="background:var(--gco-surface);border:1px solid var(--gco-border-strong);color:var(--gco-text)"><app-icon name="download" [size]="15"></app-icon>Exportar Excel</button>`,
})
export class ExportButtonComponent {}

@Component({
  selector: 'app-bandeja',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent, PageHeaderComponent, BtnComponent, BtnSoftComponent, EventLifecycleComponent],
  template: `
    <app-page-header [crumbs]="crumbs" [title]="title" [sub]="sub"><div right><ng-content select="[right]"></ng-content></div></app-page-header>

    <div class="flex items-center gap-1.5 overflow-x-auto nsc pb-1 mb-4">
      <button *ngFor="let t of tabs" type="button" (click)="active.set(t.key)" class="fx shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold"
        [ngStyle]="t.key === active() ? { background: 'var(--gco-navy)', color: '#fff' } : { background: 'var(--gco-surface)', border: '1px solid var(--gco-border)', color: 'var(--gco-text-2)' }">
        {{ t.label }}
        <span class="inline-flex items-center justify-center rounded-full text-[11px] font-bold px-1.5 min-w-5" [style.background]="t.key === active() ? 'rgba(255,255,255,.2)' : 'var(--gco-surface-2)'" [style.color]="t.key === active() ? '#fff' : 'var(--gco-text-3)'">{{ countFor(t) }}</span>
      </button>
    </div>

    <div class="grid md:grid-cols-[minmax(260px,1fr)_220px_240px] items-center gap-2 mb-4">
      <div class="flex items-center gap-2 rounded-[10px] px-3 py-2 max-w-md" style="background:var(--gco-surface);border:1px solid var(--gco-border)">
        <app-icon name="search" [size]="16" style="color:var(--gco-text-3)"></app-icon>
        <input [value]="q()" (input)="q.set($any($event.target).value)" placeholder="Buscar por nombre, código o área…" class="flex-1 bg-transparent outline-none text-sm" style="color:var(--gco-text)" />
      </div>
      <select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)" class="rounded-[10px] px-3 py-2 text-sm" style="background:white;border:1px solid var(--gco-border)">
        <option value="todos">Todos los estados</option><option *ngFor="let x of statusOptions()" [value]="x.key">{{ x.label }}</option>
      </select>
      <select [value]="promoterFilter()" (change)="promoterFilter.set($any($event.target).value)" class="rounded-[10px] px-3 py-2 text-sm" style="background:white;border:1px solid var(--gco-border)">
        <option value="todas">Todas las áreas promotoras</option><option *ngFor="let a of promoterOptions()" [value]="a">{{ a }}</option>
      </select>
    </div>

    <section style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-1)">
      <div *ngIf="rows().length === 0" class="py-16 text-center px-6">
        <p class="text-sm font-semibold">No hay eventos en esta vista</p>
        <p class="text-xs mt-1" style="color:var(--gco-text-3)">Ajusta la pestaña o los filtros para ver más resultados.</p>
      </div>
      <div *ngIf="rows().length" class="overflow-x-auto">
        <table class="w-full text-left" style="border-collapse:collapse">
          <thead><tr style="border-bottom:1px solid var(--gco-border)"><th *ngFor="let h of headers" class="px-4 py-3 text-[11px] font-bold uppercase tracking-wide" style="color:var(--gco-text-3)">{{ h }}</th></tr></thead>
          <tbody>
            <tr *ngFor="let e of rows()" style="border-bottom:1px solid var(--gco-border)">
              <td class="px-4 py-3">
                <div class="text-[13.5px] font-semibold">{{ e.nombre }}</div>
                <div class="text-[11px]" style="color:var(--gco-text-3)">{{ e.id }}<span *ngIf="e.cruce" style="color:var(--gco-red)"> · cruce de horario</span></div>
              </td>
              <td class="px-4 py-3 text-[13px]" style="color:var(--gco-text-2)">{{ e.area }}</td>
              <td class="px-4 py-3 text-[13px]" style="color:var(--gco-text-2)">{{ e.tipo ? actLabel(e.tipo) : '—' }}</td>
              <td class="px-4 py-3 min-w-[250px]">
                <div>
                  <div class="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">{{ life(e).principal }}{{ life(e).subestado ? ' · ' + life(e).subestado : '' }}</div>
                  <app-event-lifecycle [event]="e" [attendanceCount]="attendanceCount(e.id)" [compact]="true"></app-event-lifecycle>
                </div>
              </td>
              <td class="px-4 py-3 text-[13px]" style="color:var(--gco-text-2)">{{ e.periodo }}</td>
              <td class="px-4 py-3 text-[13px] font-medium" style="color:var(--gco-text)">{{ life(e).nextAction || nextAction[e.estado] || 'Abrir detalle' }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2 whitespace-nowrap">
                  <button *ngIf="showClosureAction && life(e).key === 'aprobado_pendiente_cierre' && attendanceCount(e.id) > 0" type="button" (click)="openClose(e)" class="text-[12px] font-bold px-2.5 py-1.5 rounded-lg" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">Registrar cierre</button>
                  <a [routerLink]="detailBase + '/' + e.id" class="fx inline-flex items-center gap-1 text-[12.5px] font-bold" style="color:var(--gco-green-dark)">Abrir<app-icon name="arrow-up-right" [size]="14"></app-icon></a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div *ngIf="closing()" class="fixed inset-0 z-50 flex items-center justify-center p-4" style="background:rgba(16,24,40,.42)" (click)="closing.set(null)">
      <div class="w-full max-w-lg rounded-2xl p-5" style="background:var(--gco-surface);border:1px solid var(--gco-border)" (click)="$event.stopPropagation()">
        <div class="flex items-start justify-between gap-3">
          <div><h3 class="text-lg font-extrabold">Registrar cierre del evento</h3><p class="text-sm mt-1" style="color:var(--gco-text-2)">{{ closing()!.nombre }}</p></div>
          <button (click)="closing.set(null)">✕</button>
        </div>
        <div class="mt-4 rounded-xl p-4" style="background:var(--gco-blue-soft)">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div><div class="text-[11px]" style="color:var(--gco-text-3)">Invitados iniciales</div><b class="text-xl">{{ invitedCount(closing()!) }}</b></div>
            <div><div class="text-[11px]" style="color:var(--gco-text-3)">Asistentes registrados</div><b class="text-xl">{{ attendedCount(closing()!.id) }}</b></div>
            <div><div class="text-[11px]" style="color:var(--gco-text-3)">Cumplimiento</div><b class="text-xl">{{ closureAttendancePct(closing()!) }}%</b></div>
            <div><div class="text-[11px]" style="color:var(--gco-text-3)">Lectura de cupos</div><b class="text-sm">{{ capacityReading(closing()!) }}</b></div>
          </div>
          <p class="text-xs mt-3" style="color:var(--gco-text-2)">{{ closureReading(closing()!) }}</p>
        </div>
        <label class="block mt-4 text-sm font-bold">Resultado de cierre</label>
        <select [value]="closureResult()" (change)="closureResult.set($any($event.target).value)" class="w-full mt-2 rounded-lg px-3 py-2.5 text-sm" style="border:1px solid var(--gco-border);background:var(--gco-surface)">
          <option value="satisfactorio">Satisfactorio</option><option value="no_satisfactorio">No satisfactorio</option><option value="rechazado_comite">Rechazado por el comité</option><option value="aplazado_comite">Aplazado por el comité</option>
        </select>
        <label class="block mt-4 text-sm font-bold">Comentario</label>
        <textarea [value]="closureComment()" (input)="closureComment.set($any($event.target).value)" rows="3" placeholder="Resume el resultado, las novedades o el motivo de la decisión." class="w-full mt-2 rounded-lg px-3 py-2.5 text-sm" style="border:1px solid var(--gco-border);background:var(--gco-surface)"></textarea>
        <div class="mt-5 flex justify-end gap-2"><app-btn-soft (clicked)="closing.set(null)">Cancelar</app-btn-soft><app-btn icon="check-circle-2" (clicked)="registerClosure()">Guardar cierre</app-btn></div>
      </div>
    </div>`,
})
export class BandejaComponent implements OnInit {
  @Input() title = ''
  @Input() sub?: string
  @Input() crumbs?: string[]
  @Input() tabs: BandejaTab[] = []
  @Input() filter?: (e: GcoEvent) => boolean
  @Input() detailBase = '/evento'
  @Input() showClosureAction = false

  headers = ['Evento', 'Área', 'Tipo', 'Estado', 'Periodo', 'Próxima acción', '']
  nextAction = NEXT_ACTION
  active = signal('todos')
  q = signal('')
  statusFilter = signal('todos')
  promoterFilter = signal('todas')
  closing = signal<GcoEvent | null>(null)
  closureResult = signal<EventClosureResult>('satisfactorio')
  closureComment = signal('')

  constructor(private store: GcoStore, private route: ActivatedRoute) {}

  ngOnInit() {
    this.active.set(this.tabs[0]?.key ?? 'todos')
    this.route.queryParamMap.subscribe((p) => { const t = p.get('tab'); if (t && this.tabs.some((x) => x.key === t)) this.active.set(t) })
  }

  private events = computed(() => this.store.state().events)
  private scoped = computed(() => (this.filter ? this.events().filter(this.filter) : this.events()))
  promoterOptions = computed(() => [...new Set(this.scoped().map((e:any) => e.areaPromotora || e.area).filter(Boolean))].sort())
  statusOptions = computed(() => { const seen = new Map<string,string>(); this.scoped().forEach((e:any) => { const l=this.life(e); seen.set(l.key, l.subestado ? `${l.principal} · ${l.subestado}` : l.principal) }); return [...seen].map(([key,label]) => ({key,label})) })
  actLabel(t: any) { return ACT[t as keyof typeof ACT]?.[0] || '—' }
  life(e: GcoEvent) { return getEventLifecycle(e, this.attendanceCount(e.id)) }
  attendanceCount(id: string) { return this.store.state().attendance.filter((a) => a.eventId === id).length }
  attendedCount(id: string) { return this.store.state().attendance.filter((a:any) => a.eventId === id && ['asistio','parcial','Asistió'].includes(a.estado)).length }
  invitedCount(e: any) { return Number(e.publicoObjetivo || e.cupos || this.store.state().enrollments.filter((x:any)=>x.eventId===e.id).length || 0) }
  closureAttendancePct(e: any) { const invited=this.invitedCount(e); return invited ? Math.round(this.attendedCount(e.id)*100/invited) : 0 }
  capacityReading(e: any) { const cupos=Number(e.cupos || 0); if (!cupos) return 'Sin límite de cupos'; const diff=this.attendedCount(e.id)-cupos; return diff===0 ? 'Cupo exacto' : diff>0 ? `+${diff} sobre cupos` : `${Math.abs(diff)} cupos libres` }
  closureReading(e: any) { const invited=this.invitedCount(e), attended=this.attendedCount(e.id), diff=attended-invited; const participation=diff===0?'La asistencia coincidió con la convocatoria inicial.':diff>0?`Llegaron ${diff} personas adicionales frente a la convocatoria inicial.`:`Asistieron ${Math.abs(diff)} personas menos que las invitadas inicialmente.`; return `${participation} ${this.capacityReading(e)}.` }
  countFor(tab: BandejaTab) { return tab.match ? this.scoped().filter(tab.match).length : this.scoped().length }

  rows = computed(() => {
    const tab = this.tabs.find((t) => t.key === this.active())
    let list = tab?.match ? this.scoped().filter(tab.match) : this.scoped()
    if (this.statusFilter() !== 'todos') list = list.filter((e:any) => this.life(e).key === this.statusFilter())
    if (this.promoterFilter() !== 'todas') list = list.filter((e:any) => (e.areaPromotora || e.area) === this.promoterFilter())
    const needle = this.q().trim().toLowerCase()
    if (needle) list = list.filter((e) => e.nombre.toLowerCase().includes(needle) || e.id.toLowerCase().includes(needle) || e.area.toLowerCase().includes(needle))
    return list
  })

  openClose(e: GcoEvent) { this.closing.set(e); this.closureComment.set(''); this.closureResult.set('satisfactorio') }
  registerClosure() {
    const c = this.closing(); if (!c) return
    const ok = this.store.registerEventClosure(c.id, this.store.state().session.userId, this.closureResult(), this.closureComment().trim() || undefined)
    if (ok) { this.closing.set(null); this.closureComment.set(''); this.closureResult.set('satisfactorio') }
  }
}
