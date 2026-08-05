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
    <app-page-header title="Accesos, roles y Áreas promotoras" sub="Aprueba solicitudes, administra permisos y mantiene el catálogo de Áreas promotoras."></app-page-header>
    <div *ngIf="toast()" class="mb-4 p-3 rounded-xl flex gap-2" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="17"></app-icon>{{ toast() }}</div>

    <div class="flex gap-2 mb-4 flex-wrap">
      <button (click)="tab.set('pendientes')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='pendientes'?'var(--gco-navy)':'white'" [style.color]="tab()==='pendientes'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Solicitudes por decidir · {{ pending().length }}</button>
      <button (click)="tab.set('vigentes')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='vigentes'?'var(--gco-navy)':'white'" [style.color]="tab()==='vigentes'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Accesos vigentes · {{ grantRows().length }}</button>
      <button (click)="tab.set('areas')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='areas'?'var(--gco-navy)':'white'" [style.color]="tab()==='areas'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Áreas promotoras · {{ promoterAreas().length }}</button>
      <button (click)="tab.set('historial')" class="px-4 py-2 rounded-full text-sm font-bold" [style.background]="tab()==='historial'?'var(--gco-navy)':'white'" [style.color]="tab()==='historial'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)">Historial · {{ historic().length }}</button>
    </div>

    <div class="flex items-center gap-2 rounded-xl px-3 py-2 mb-4 max-w-md" style="background:white;border:1px solid var(--gco-border)"><app-icon name="search" [size]="16"></app-icon><input [value]="q()" (input)="q.set($any($event.target).value)" class="outline-none flex-1 text-sm" placeholder="Buscar persona o comunidad" /></div>

    <div *ngIf="tab()==='pendientes'" class="grid md:grid-cols-2 gap-3 mb-4">
      <app-card class="p-4" style="display:block"><div class="flex justify-between gap-2"><div><div class="text-xs uppercase">Ejemplo pendiente</div><b>Crear Área promotora · Academia Comercial</b></div><app-status-chip [map]="AS" k="enviada"></app-status-chip></div><p class="text-xs mt-2">Descripción: centralizar formaciones de ventas. Persona gestora: Laura Roldán.</p></app-card>
      <app-card class="p-4" style="display:block"><div class="flex justify-between gap-2"><div><div class="text-xs uppercase">Ejemplo realizado</div><b>Crear Área promotora · Cultura y Liderazgo</b></div><app-status-chip [map]="AS" k="aprobada"></app-status-chip></div><p class="text-xs mt-2">Aprobada por For+. Ya está disponible en el catálogo y en Crear evento.</p></app-card>
    </div>

    <app-card *ngIf="tab()==='areas'" class="p-5" style="display:block">
      <div class="flex flex-wrap justify-between gap-3 mb-4"><div><h3 class="font-extrabold">Catálogo de Áreas promotoras</h3><p class="text-xs mt-1">For+ puede crear, editar, desactivar o reactivar áreas. Los cambios alimentan Solicitar acceso y Crear evento.</p></div><button (click)="showNewArea.set(!showNewArea())" class="px-3 py-2 rounded-lg text-sm font-bold text-white" style="background:var(--gco-green)">+ Crear nueva</button></div>
      <div *ngIf="showNewArea()" class="grid md:grid-cols-2 gap-3 rounded-xl p-4 mb-4" style="background:var(--gco-surface-2)">
        <input class="in" placeholder="Nombre del área" [value]="newAreaName()" (input)="newAreaName.set($any($event.target).value)"/>
        <input class="in" placeholder="Descripción" [value]="newAreaDescription()" (input)="newAreaDescription.set($any($event.target).value)"/>
        <label><span class="text-xs font-bold">Año de la proyección</span><input type="number" min="2026" class="in mt-1" [value]="newAreaYear()" (input)="newAreaYear.set(+$any($event.target).value)"/></label>
        <label><span class="text-xs font-bold">Horas proyectadas del año</span><input type="number" min="0" step="0.5" class="in mt-1" [value]="newAreaHours()" (input)="newAreaHours.set(+$any($event.target).value)"/></label>
        <p class="md:col-span-2 text-xs" style="color:var(--gco-text-3)">La creación exige una proyección anual porque este valor alimenta cumplimiento, utilización, alertas y analítica del Área promotora.</p>
        <button (click)="addArea()" class="md:col-span-2 rounded-lg py-2.5 font-bold text-white" style="background:var(--gco-green)">Guardar área y proyección anual</button>
      </div>
      <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr style="background:var(--gco-surface-2)"><th class="p-3 text-left">Área promotora</th><th class="p-3 text-left">Descripción</th><th class="p-3 text-left">Proyección anual</th><th class="p-3 text-left">Estado</th><th class="p-3 text-left">Acciones</th></tr></thead><tbody><tr *ngFor="let a of promoterAreas(); let i=index" class="border-t"><td class="p-3 font-bold"><input *ngIf="editingArea()===i" class="in" [value]="a.name" (input)="renameArea(i,$any($event.target).value)"/><span *ngIf="editingArea()!==i">{{ a.name }}</span></td><td class="p-3">{{ a.desc }}</td><td class="p-3"><b>{{ a.hours }} h</b><div class="text-xs">Año {{ a.year }}</div></td><td class="p-3"><span class="rounded-full px-2 py-1 text-xs" [style.background]="a.active?'var(--gco-green-soft)':'var(--gco-surface-2)'">{{ a.active ? 'Activa' : 'Inactiva' }}</span></td><td class="p-3"><button (click)="editingArea.set(editingArea()===i?null:i)" class="font-bold mr-3">{{ editingArea()===i?'Guardar':'Editar' }}</button><button (click)="toggleArea(i)" class="font-bold" [style.color]="a.active?'var(--gco-red)':'var(--gco-green-dark)'">{{ a.active?'Desactivar':'Activar' }}</button></td></tr></tbody></table></div>
    </app-card>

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
  tab = signal<'pendientes' | 'vigentes' | 'historial' | 'areas'>('pendientes')
  promoterAreas = signal([
    {name:'For+ / Formación',desc:'Formación corporativa y desarrollo',active:true,year:2026,hours:180},
    {name:'Bienestar',desc:'Experiencias de bienestar',active:true,year:2026,hours:35},
    {name:'Makers / Nexus',desc:'Comunidades técnicas y de innovación',active:true,year:2026,hours:16},
    {name:'Cultura y Liderazgo',desc:'Cultura, liderazgo y conversaciones',active:true,year:2026,hours:60},
  ])
  showNewArea = signal(false)
  newAreaName = signal('')
  newAreaDescription = signal('')
  newAreaYear = signal(new Date().getFullYear())
  newAreaHours = signal<number>(0)
  editingArea = signal<number|null>(null)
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
    return (this.tab() === 'pendientes' ? this.pending() : this.tab() === 'historial' ? this.historic() : []).filter((r) => !needle || `${r.solicitante} ${r.comunidad}`.toLowerCase().includes(needle))
  })
  detailFields = computed(() => { const d = this.detail(); return d ? [['Correo', d.correo], ['Cargo', d.cargo], ['Área', d.area], ['Vicepresidencia', d.vp], ['Comunidad solicitada', d.comunidad], ['Responsable', d.responsable], ['Año proyección inicial', d.anoMetaInicial], ['Horas proyectadas del año', d.horasProyectadasAnuales != null ? d.horasProyectadasAnuales + ' h' : undefined]] as [string, any][] : [] })

  addArea() { const n=this.newAreaName().trim(); const h=this.newAreaHours(); const y=this.newAreaYear(); if(!n || h<=0 || y<2026)return; const desc=this.newAreaDescription().trim()||'Nueva Área promotora creada por For+'; this.promoterAreas.update(xs=>[...xs,{name:n,desc,active:true,year:y,hours:h}]); this.store.updatePromoterAreaCapacity(n,y,h,this.actor()); this.newAreaName.set(''); this.newAreaDescription.set(''); this.newAreaHours.set(0); this.showNewArea.set(false); this.flash('Área promotora creada con su proyección anual.') }
  toggleArea(i:number) { this.promoterAreas.update(xs=>xs.map((x,j)=>j===i?{...x,active:!x.active}:x)) }
  renameArea(i:number,v:string) { this.promoterAreas.update(xs=>xs.map((x,j)=>j===i?{...x,name:v}:x)) }
  roleLabelOf = roleLabel
  isPending(r: AccessRequest) { return ['enviada', 'revision'].includes(r.estado) }
  changeRole(g: any, v: string) { this.store.changeGrantRole(g.name, g.reqId, roleCode(v), this.actor()) }
  private flash(m: string) { this.toast.set(m); setTimeout(() => this.toast.set(''), 3000) }
  review(r: AccessRequest) { if (r.estado === 'enviada') this.store.transitionAccess(r.id, 'revision', this.actor()); this.detail.set(r); this.role.set('Área promotora'); this.comment.set('') }
  approve() { const d = this.detail(); if (!d) return; if (d.tipoSolicitud === 'crear_area' && d.anoMetaInicial && d.horasProyectadasAnuales) this.store.updatePromoterAreaCapacity(d.comunidad, d.anoMetaInicial, d.horasProyectadasAnuales, this.actor()); this.store.transitionAccess(d.id, 'aprobada', this.actor(), { permisosFinales: [roleCode(this.role())], vigenciaFinal: 'Vigente hasta revocación', comentario: this.comment() || `Rol asignado: ${this.role()}` }); this.detail.set(null); this.flash('Acceso aprobado y rol asignado.') }
  devolver() { const d = this.detail(); if (!d) return; this.store.transitionAccess(d.id, 'devuelta', this.actor(), { comentario: this.comment() || 'Requiere información adicional' }); this.detail.set(null) }
  rechazar() { const d = this.detail(); if (!d || !this.comment().trim()) return; this.store.transitionAccess(d.id, 'rechazada', this.actor(), { comentario: this.comment() }); this.detail.set(null) }
}
