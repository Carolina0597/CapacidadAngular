import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, BtnComponent, LabelComponent, TextInputComponent, TextAreaComponent, StatusChipComponent } from '../ui/ui'
import { AS, AREAS, PEOPLE } from '../core/domain'
import { GcoStore, sel } from '../core/store'

const REQUEST_TYPES = [
  { value: 'rol_existente', label: 'Solicitar rol en un Área promotora existente', help: 'Permite gestionar eventos y consultar información de un área ya aprobada.' },
  { value: 'crear_area', label: 'Crear una nueva Área promotora', help: 'For+ revisará el propósito, responsable y alcance antes de incorporarla al catálogo.' },
]

@Component({
  selector: 'app-solicitar-acceso',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, CardComponent, BtnComponent, LabelComponent, TextInputComponent, TextAreaComponent, StatusChipComponent],
  template: `
    <app-page-header title="Solicitar acceso" sub="Solicita acceso a un Área promotora existente o presenta una nueva Área promotora para aprobación de For+."></app-page-header>
    <div class="flex gap-2 mb-4">
      <button (click)="tab.set('nueva')" class="px-4 py-2 rounded-lg text-sm font-bold" [style.background]="tab()==='nueva'?'var(--gco-green)':'white'" [style.color]="tab()==='nueva'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)"><app-icon name="plus-circle" [size]="15" class="inline mr-2"></app-icon>Nueva solicitud</button>
      <button (click)="tab.set('estado')" class="px-4 py-2 rounded-lg text-sm font-bold" [style.background]="tab()==='estado'?'var(--gco-green)':'white'" [style.color]="tab()==='estado'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)"><app-icon name="clock-3" [size]="15" class="inline mr-2"></app-icon>Mis solicitudes ({{ mine().length }})</button>
    </div>

    <app-card *ngIf="tab()==='nueva'" class="max-w-4xl p-5 space-y-5" style="display:block">
      <div *ngIf="ok()" class="p-3 rounded-xl flex gap-2" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="17"></app-icon>{{ ok() }}</div>
      <div class="grid md:grid-cols-2 gap-4 rounded-xl p-4" style="background:var(--gco-surface-2)">
        <div><div class="text-xs">Solicitante</div><b>{{ user().nombre }}</b><div class="text-xs">{{ user().correo }}</div></div>
        <div><div class="text-xs">Perfil actual</div><b>{{ user().cargo }}</b><div class="text-xs">{{ user().area }}</div></div>
      </div>

      <div>
        <app-label [required]="true">Tipo de solicitud</app-label>
        <div class="grid md:grid-cols-2 gap-3 mt-2">
          <button *ngFor="let t of requestTypes" type="button" (click)="requestType.set(t.value)" class="text-left rounded-xl border p-4" [style.border-color]="requestType()===t.value?'var(--gco-green)':'var(--gco-border)'" [style.background]="requestType()===t.value?'var(--gco-green-soft)':'white'">
            <div class="flex items-start gap-3"><span class="mt-1 w-4 h-4 rounded-full border grid place-items-center" [style.border-color]="requestType()===t.value?'var(--gco-green)':'var(--gco-border)'"><i *ngIf="requestType()===t.value" class="w-2 h-2 rounded-full" style="background:var(--gco-green)"></i></span><div><b class="text-sm">{{ t.label }}</b><p class="text-xs mt-1" style="color:var(--gco-text-3)">{{ t.help }}</p></div></div>
          </button>
        </div>
      </div>

      <div *ngIf="requestType()==='rol_existente'">
        <app-label [required]="true">Área o comunidad que gestionará</app-label>
        <select class="w-full mt-1 px-3 py-2.5 rounded-lg border bg-white" [value]="comunidad()" (change)="comunidad.set($any($event.target).value)"><option value="">Selecciona un Área promotora existente</option><option *ngFor="let a of areas" [value]="a">{{ a }}</option></select>
        <p class="text-xs mt-1" style="color:var(--gco-text-3)">Una persona puede tener acceso a una o varias Áreas promotoras. Al ingresar podrá seleccionar cuál desea consultar.</p>
      </div>

      <div *ngIf="requestType()==='crear_area'" class="space-y-4 rounded-xl p-4" style="background:var(--gco-blue-soft)">
        <div class="grid md:grid-cols-2 gap-4">
          <div><app-label [required]="true">Nombre de la nueva Área promotora</app-label><app-text-input [value]="otraNombre()" (valueChange)="otraNombre.set($event)" placeholder="Ej. Comunidad de Liderazgo"></app-text-input></div>
          <div><app-label [required]="true">Persona que gestionará el rol</app-label><select class="w-full mt-1 px-3 py-2.5 rounded-lg border bg-white" [value]="gestor()" (change)="gestor.set($any($event.target).value)"><option value="">Selecciona una persona del Directorio Activo</option><option *ngFor="let p of people" [value]="p">{{ p }}</option></select></div>
        </div>
        <div><app-label [required]="true">Descripción del Área promotora</app-label><app-text-area [value]="otraDescripcion()" (valueChange)="otraDescripcion.set($event)" placeholder="Describe su propósito, alcance, público y tipos de eventos que gestionará"></app-text-area></div>
        <div class="grid md:grid-cols-2 gap-4 rounded-xl p-4" style="background:white;border:1px solid var(--gco-border)">
          <div><app-label [required]="true">Año de la proyección inicial</app-label><input type="number" min="2026" max="2100" class="in mt-1" [value]="anoMeta()" (input)="anoMeta.set(+$any($event.target).value)"/></div>
          <div><app-label [required]="true">Horas proyectadas de eventos para el año</app-label><input type="number" min="0" step="0.5" class="in mt-1" [value]="horasMeta()" (input)="horasMeta.set(+$any($event.target).value)" placeholder="Ej. 120"/></div>
          <p class="md:col-span-2 text-xs" style="color:var(--gco-text-3)"><b>Base de las métricas:</b> esta proyección representa las horas que el Área promotora planea ejecutar durante el año seleccionado. For+ la valida al aprobar la creación y, después, es el único rol que puede administrarla o modificarla.</p>
        </div>
        <div class="rounded-lg p-3 text-xs" style="background:white;border:1px solid var(--gco-border)"><b>Al aprobarse:</b> el nombre se incorporará automáticamente al catálogo de Áreas promotoras, al formulario de creación de eventos y a los filtros de consulta. La proyección anual quedará registrada para el año indicado.</div>
      </div>
      <div><app-label [required]="true">Justificación</app-label><app-text-area [value]="justificacion()" (valueChange)="justificacion.set($event)" placeholder="Explica por qué necesitas crear o gestionar esta Área promotora"></app-text-area></div>
      <div class="flex justify-end"><app-btn icon="send" (clicked)="send()">Enviar solicitud</app-btn></div>
    </app-card>

    <div *ngIf="tab()==='estado'" class="space-y-3">
      <app-card *ngFor="let r of mine()" class="p-5" style="display:block">
        <div class="flex flex-col md:flex-row md:items-start gap-3"><div class="flex-1"><div class="flex items-center gap-2"><app-icon name="file-text" [size]="17"></app-icon><b>{{ r.comunidad }}</b><app-status-chip [map]="AS" [k]="r.estado"></app-status-chip></div><p class="text-xs mt-1 font-semibold" style="color:var(--gco-blue)">{{ $any(r).tipoSolicitud === 'crear_area' ? 'Creación de nueva Área promotora' : 'Acceso a Área promotora existente' }}</p><p class="text-sm mt-2">{{ r.justificacion }}</p><div class="text-xs mt-2" style="color:var(--gco-text-3)">Enviada: {{ r.createdAt.slice(0,10) }} · Responsable: {{ r.responsable }}<span *ngIf="$any(r).personaGestora"> · Gestor propuesto: {{ $any(r).personaGestora }}</span></div><div *ngIf="r.observaciones" class="mt-3 rounded-lg p-3 text-sm" style="background:var(--gco-surface-2)"><b>Observación de For+:</b> {{ r.observaciones }}</div></div><div class="md:text-right"><div class="text-xs">Rol definido</div><b>{{ r.permisosFinales?.length ? r.permisosFinales!.join(', ') : 'Pendiente de decisión' }}</b></div></div>
      </app-card>
      <app-card *ngIf="!mine().length" class="p-10 text-center" style="display:block">Aún no tienes solicitudes.</app-card>
    </div>`,
})
export class SolicitarAccesoComponent {
  AS = AS
  requestTypes = REQUEST_TYPES
  areas = AREAS
  people = PEOPLE
  tab = signal<'nueva' | 'estado'>('nueva')
  ok = signal('')
  requestType = signal<'rol_existente' | 'crear_area'>('rol_existente')

  constructor(private store: GcoStore) {
    const u = sel.user(this.store.state())
    this.comunidad.set(AREAS.includes(u.area) ? u.area : '')
    this.gestor.set(u.nombre)
  }
  user = computed(() => sel.user(this.store.state()))
  mine = computed(() => sel.accessByUser(this.user().nombre)(this.store.state()))
  comunidad = signal('')
  otraNombre = signal('')
  otraDescripcion = signal('')
  gestor = signal('')
  justificacion = signal('')
  anoMeta = signal(new Date().getFullYear())
  horasMeta = signal<number>(0)

  send() {
    const u = this.user()
    const creating = this.requestType() === 'crear_area'
    const area = creating ? this.otraNombre().trim() : this.comunidad().trim()
    if (!area || !this.justificacion().trim()) return
    if (creating && (!this.gestor().trim() || !this.otraDescripcion().trim() || this.anoMeta() < 2026 || this.horasMeta() <= 0)) return
    this.store.createAccessRequest({
      solicitante: u.nombre, correo: u.correo, cargo: u.cargo, area: u.area, vp: u.vp,
      comunidad: area, tipoSolicitud: this.requestType(), personaGestora: creating ? this.gestor() : undefined,
      descripcionAreaPromotora: creating ? this.otraDescripcion().trim() : undefined,
      anoMetaInicial: creating ? this.anoMeta() : undefined,
      horasProyectadasAnuales: creating ? this.horasMeta() : undefined,
      tipos: [], roles: ['area_promotora'], responsable: creating ? this.gestor() : u.nombre,
      fechaInicio: new Date().toISOString().slice(0,10), vigencia: 'Vigente hasta revocación',
      justificacion: this.justificacion().trim(), observaciones: ''
    }, this.store.state().session.userId, false)
    this.ok.set('Solicitud enviada a For+.')
    this.tab.set('estado')
  }
}
