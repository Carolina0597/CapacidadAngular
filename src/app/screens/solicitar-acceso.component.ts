import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, CardComponent, BtnComponent, LabelComponent, TextInputComponent, TextAreaComponent, StatusChipComponent } from '../ui/ui'
import { AS } from '../core/domain'
import { GcoStore, sel } from '../core/store'

const TIPOS = ['Formación', 'Sensibilización', 'Experiencias', 'Asesorías', 'Otro']

@Component({
  selector: 'app-solicitar-acceso',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, CardComponent, BtnComponent, LabelComponent, TextInputComponent, TextAreaComponent, StatusChipComponent],
  template: `
    <app-page-header title="Solicitar acceso" sub="Solicita habilitación como Área promotora o administrador For+. La decisión y el rol final los define For+."></app-page-header>
    <div class="flex gap-2 mb-4">
      <button (click)="tab.set('nueva')" class="px-4 py-2 rounded-lg text-sm font-bold" [style.background]="tab()==='nueva'?'var(--gco-green)':'white'" [style.color]="tab()==='nueva'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)"><app-icon name="plus-circle" [size]="15" class="inline mr-2"></app-icon>Nueva solicitud</button>
      <button (click)="tab.set('estado')" class="px-4 py-2 rounded-lg text-sm font-bold" [style.background]="tab()==='estado'?'var(--gco-green)':'white'" [style.color]="tab()==='estado'?'white':'var(--gco-text-2)'" style="border:1px solid var(--gco-border)"><app-icon name="clock-3" [size]="15" class="inline mr-2"></app-icon>Mis solicitudes ({{ mine().length }})</button>
    </div>

    <app-card *ngIf="tab()==='nueva'" class="max-w-3xl p-5 space-y-5" style="display:block">
      <div *ngIf="ok()" class="p-3 rounded-xl flex gap-2" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="17"></app-icon>{{ ok() }}</div>
      <div class="grid md:grid-cols-2 gap-4 rounded-xl p-4" style="background:var(--gco-surface-2)">
        <div><div class="text-xs">Solicitante</div><b>{{ user().nombre }}</b><div class="text-xs">{{ user().correo }}</div></div>
        <div><div class="text-xs">Perfil actual</div><b>{{ user().cargo }}</b><div class="text-xs">{{ user().area }}</div></div>
      </div>
      <div><app-label [required]="true">Área o comunidad que gestionará</app-label><app-text-input [value]="comunidad()" (valueChange)="comunidad.set($event)"></app-text-input></div>
      <div><app-label>Tipo de espacios</app-label><div class="flex flex-wrap gap-2 mt-2"><button *ngFor="let t of tipos" (click)="toggle(t)" class="px-3 py-2 rounded-lg text-xs font-semibold" style="border:1px solid var(--gco-border)" [style.background]="selectedTipos().includes(t)?'var(--gco-green-soft)':'white'">{{ t }}</button></div></div>
      <div><app-label [required]="true">Responsable que respalda</app-label><app-text-input [value]="responsable()" (valueChange)="responsable.set($event)"></app-text-input></div>
      <div><app-label [required]="true">Justificación</app-label><app-text-area [value]="justificacion()" (valueChange)="justificacion.set($event)" placeholder="Explica brevemente por qué necesitas gestionar eventos"></app-text-area></div>
      <div class="flex justify-end"><app-btn icon="send" (clicked)="send()">Enviar solicitud</app-btn></div>
    </app-card>

    <div *ngIf="tab()==='estado'" class="space-y-3">
      <app-card *ngFor="let r of mine()" class="p-5" style="display:block">
        <div class="flex flex-col md:flex-row md:items-start gap-3">
          <div class="flex-1">
            <div class="flex items-center gap-2"><app-icon name="file-text" [size]="17"></app-icon><b>{{ r.comunidad }}</b><app-status-chip [map]="AS" [k]="r.estado"></app-status-chip></div>
            <p class="text-sm mt-2">{{ r.justificacion }}</p>
            <div class="text-xs mt-2" style="color:var(--gco-text-3)">Enviada: {{ r.createdAt.slice(0,10) }} · Responsable: {{ r.responsable }}</div>
            <div *ngIf="r.observaciones" class="mt-3 rounded-lg p-3 text-sm" style="background:var(--gco-surface-2)"><b>Observación de For+:</b> {{ r.observaciones }}</div>
          </div>
          <div class="md:text-right"><div class="text-xs">Rol definido</div><b>{{ r.permisosFinales?.length ? r.permisosFinales!.join(', ') : 'Pendiente de decisión' }}</b></div>
        </div>
      </app-card>
      <app-card *ngIf="!mine().length" class="p-10 text-center" style="display:block">Aún no tienes solicitudes.</app-card>
    </div>`,
})
export class SolicitarAccesoComponent {
  AS = AS
  tipos = TIPOS
  tab = signal<'nueva' | 'estado'>('nueva')
  ok = signal('')
  selectedTipos = signal<string[]>([])

  constructor(private store: GcoStore) {
    const u = sel.user(this.store.state())
    this.comunidad.set(u.area || '')
    this.responsable.set(u.lider || '')
  }
  user = computed(() => sel.user(this.store.state()))
  mine = computed(() => sel.accessByUser(this.user().nombre)(this.store.state()))
  comunidad = signal('')
  responsable = signal('')
  justificacion = signal('')

  toggle(t: string) { this.selectedTipos.update((v) => (v.includes(t) ? v.filter((x) => x !== t) : [...v, t])) }
  send() {
    if (!this.comunidad().trim() || !this.responsable().trim() || !this.justificacion().trim()) return
    const u = this.user()
    this.store.createAccessRequest({ id: '', solicitante: u.nombre, correo: u.correo, cargo: u.cargo, area: u.area, vp: u.vp, comunidad: this.comunidad(), tipos: this.selectedTipos(), roles: [], responsable: this.responsable(), fechaInicio: '', vigencia: 'Definida por For+', justificacion: this.justificacion(), observaciones: '', adjuntos: [] } as any, u.nombre, false)
    this.ok.set('Solicitud enviada. Podrás consultar el estado aquí y recibirás el correo simulado en el sobre.')
    this.tab.set('estado')
  }
}
