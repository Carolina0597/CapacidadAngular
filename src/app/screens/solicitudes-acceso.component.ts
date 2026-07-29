import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, ChipComponent, LabelComponent, ModalComponent, SelectComponent, StatusChipComponent, TextAreaComponent } from '../ui/ui'
import { AS, type AccessRequest } from '../core/domain'
import { GcoStore, sel } from '../core/store'

const ROLE_OPTIONS = ['Área promotora', 'Administrador For+']
const roleCode = (label: string) => (label === 'Administrador For+' ? 'for_plus' : 'area_promotora')
const roleLabel = (code: string) => (code === 'for_plus' ? 'Administrador For+' : 'Área promotora')

@Component({
  selector: 'app-solicitudes-acceso',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, CardComponent, BtnComponent, BtnSoftComponent, ChipComponent, LabelComponent, ModalComponent, SelectComponent, StatusChipComponent, TextAreaComponent],
  template: `
    <app-page-header title="Accesos y roles" sub="Aprueba solicitudes y administra en el mismo lugar los accesos vigentes."></app-page-header>
    <div *ngIf="toast()" class="mb-4 p-3 rounded-xl flex gap-2" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="17"></app-icon>{{ toast() }}</div>

    <div class="flex gap-2 mb-4 flex-wrap">
      <button (click)="tab.set('pendientes')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='pendientes'?'var(--gco-navy)':'white'" [style.color]="tab()==='pendientes'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Solicitudes por decidir · {{ pending().length }}</button>
      <button (click)="tab.set('vigentes')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='vigentes'?'var(--gco-navy)':'white'" [style.color]="tab()==='vigentes'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Accesos vigentes · {{ grantRows().length }}</button>
      <button (click)="tab.set('historial')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='historial'?'var(--gco-navy)':'white'" [style.color]="tab()==='historial'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Historial · {{ historic().length }}</button>
    </div>

    <div class="flex items-center gap-2 rounded-xl px-3 py-2 mb-4 max-w-md" style="background:white;border:1px solid var(--gco-border)"><app-icon name="search" [size]="16"></app-icon><input [value]="q()" (input)="q.set($any($event.target).value)" class="outline-none flex-1 text-sm" placeholder="Buscar persona o comunidad" /></div>

    <app-card *ngIf="tab()==='vigentes'" class="overflow-x-auto" style="display:block">
      <table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left" *ngFor="let h of ['Persona','Comunidad','Rol','Vigencia','Acciones']">{{ h }}</th></tr></thead>
      <tbody><tr *ngFor="let g of grantRows()" class="border-t">
        <td class="p-3 font-bold">{{ g.name }}</td><td class="p-3">{{ g.comunidad }}</td>
        <td class="p-3"><app-select [value]="roleLabelOf(g.permisos[0])" (valueChange)="changeRole(g, $event)" [options]="roleOptions"></app-select></td>
        <td class="p-3">{{ g.vigencia }}</td>
        <td class="p-3"><button (click)="store.revokeGrant(g.name, g.reqId, actor())" class="text-red-600 font-bold inline-flex gap-1"><app-icon name="trash-2" [size]="14"></app-icon>Retirar acceso</button></td>
      </tr></tbody></table>
      <div *ngIf="!grantRows().length" class="p-10 text-center">No hay accesos vigentes.</div>
    </app-card>

    <app-card *ngIf="tab()!=='vigentes'" class="overflow-x-auto" style="display:block">
      <table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left" *ngFor="let h of ['Solicitante','Área/comunidad','Responsable','Motivo','Estado','']">{{ h }}</th></tr></thead>
      <tbody><tr *ngFor="let r of rows()" class="border-t">
        <td class="p-3"><b>{{ r.solicitante }}</b><div class="text-xs">{{ r.cargo }} · {{ r.area }}</div></td>
        <td class="p-3">{{ r.comunidad }}</td><td class="p-3">{{ r.responsable }}</td>
        <td class="p-3 max-w-xs truncate">{{ r.justificacion }}</td>
        <td class="p-3"><app-status-chip [map]="AS" [k]="r.estado"></app-status-chip></td>
        <td class="p-3"><button (click)="review(r)" class="font-bold text-green-700 inline-flex gap-1"><app-icon name="eye" [size]="14"></app-icon>Revisar</button></td>
      </tr></tbody></table>
      <div *ngIf="!rows().length" class="p-10 text-center">No hay registros.</div>
    </app-card>

    <app-modal [open]="!!detail()" (closed)="detail.set(null)" [title]="detail() ? 'Solicitud de ' + detail()!.solicitante : ''" [w]="680" [hasFooter]="true">
      <div *ngIf="detail()" class="space-y-5">
        <div class="grid md:grid-cols-2 gap-4">
          <div *ngFor="let f of detailFields()"><div class="text-xs uppercase" style="color:var(--gco-text-3)">{{ f[0] }}</div><b>{{ f[1] || '—' }}</b></div>
        </div>
        <div><div class="text-xs uppercase">Tipos de espacio</div><div class="flex gap-2 mt-1 flex-wrap"><app-chip *ngFor="let t of detail()!.tipos">{{ t }}</app-chip></div></div>
        <div><div class="text-xs uppercase">Justificación</div><p class="mt-1">{{ detail()!.justificacion }}</p></div>
        <ng-container *ngIf="isPending(detail()!)">
          <div><app-label>Rol que otorgará For+</app-label><app-select [value]="role()" (valueChange)="role.set($event)" [options]="roleOptions"></app-select></div>
          <div><app-label>Observaciones de la decisión</app-label><app-text-area [value]="comment()" (valueChange)="comment.set($event)"></app-text-area></div>
        </ng-container>
      </div>
      <ng-container footer>
        <ng-container *ngIf="detail() && isPending(detail()!); else closeOnly">
          <app-btn-soft (clicked)="devolver()">Devolver</app-btn-soft>
          <app-btn tone="red" (clicked)="rechazar()">Rechazar</app-btn>
          <app-btn (clicked)="approve()">Aprobar acceso</app-btn>
        </ng-container>
        <ng-template #closeOnly><app-btn-soft (clicked)="detail.set(null)">Cerrar</app-btn-soft></ng-template>
      </ng-container>
    </app-modal>`,
})
export class SolicitudesAccesoComponent {
  AS = AS
  roleOptions = ROLE_OPTIONS
  tab = signal<'pendientes' | 'vigentes' | 'historial'>('pendientes')
  q = signal('')
  detail = signal<AccessRequest | null>(null)
  role = signal('Área promotora')
  comment = signal('')
  toast = signal('')

  constructor(public store: GcoStore) {}
  private requests = computed(() => sel.accessInbox(this.store.state()))
  private grants = computed(() => this.store.state().grants)
  actor = computed(() => this.store.state().session.userId)
  pending = computed(() => this.requests().filter((r) => ['enviada', 'revision'].includes(r.estado)))
  historic = computed(() => this.requests().filter((r) => !['enviada', 'revision'].includes(r.estado)))
  grantRows = computed(() => Object.entries(this.grants()).flatMap(([name, items]) => items.map((g) => ({ name, ...g }))))
  rows = computed(() => {
    const needle = this.q().toLowerCase()
    return (this.tab() === 'pendientes' ? this.pending() : this.historic()).filter((r) => !needle || `${r.solicitante} ${r.comunidad}`.toLowerCase().includes(needle))
  })
  detailFields = computed(() => { const d = this.detail(); return d ? [['Correo', d.correo], ['Cargo', d.cargo], ['Área', d.area], ['Vicepresidencia', d.vp], ['Comunidad solicitada', d.comunidad], ['Responsable', d.responsable]] as [string, any][] : [] })

  roleLabelOf = roleLabel
  isPending(r: AccessRequest) { return ['enviada', 'revision'].includes(r.estado) }
  changeRole(g: any, v: string) { this.store.changeGrantRole(g.name, g.reqId, roleCode(v), this.actor()) }
  private flash(m: string) { this.toast.set(m); setTimeout(() => this.toast.set(''), 3000) }
  review(r: AccessRequest) { if (r.estado === 'enviada') this.store.transitionAccess(r.id, 'revision', this.actor()); this.detail.set(r); this.role.set('Área promotora'); this.comment.set('') }
  approve() { const d = this.detail(); if (!d) return; this.store.transitionAccess(d.id, 'aprobada', this.actor(), { permisosFinales: [roleCode(this.role())], vigenciaFinal: 'Vigente hasta revocación', comentario: this.comment() || `Rol asignado: ${this.role()}` }); this.detail.set(null); this.flash('Acceso aprobado y rol asignado.') }
  devolver() { const d = this.detail(); if (!d) return; this.store.transitionAccess(d.id, 'devuelta', this.actor(), { comentario: this.comment() || 'Requiere información adicional' }); this.detail.set(null) }
  rechazar() { const d = this.detail(); if (!d || !this.comment().trim()) return; this.store.transitionAccess(d.id, 'rechazada', this.actor(), { comentario: this.comment() }); this.detail.set(null) }
}
