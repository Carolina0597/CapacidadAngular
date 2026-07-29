import { Component, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, ChipComponent, BtnComponent } from '../ui/ui'
import { ROLE_LABEL } from '../core/domain'
import { GcoStore, sel } from '../core/store'

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, ChipComponent, BtnComponent],
  template: `
    <app-page-header [crumbs]="['Inicio','Comunicaciones']" title="Comunicaciones y notificaciones" sub="Gestiona mensajes operativos y campañas genéricas de For+."></app-page-header>
    <section *ngIf="role() === 'for_plus'" class="p-5 mb-5 rounded-2xl" style="background:var(--gco-surface);border:1px solid var(--gco-border)">
      <div class="flex items-start gap-3"><span class="inline-flex items-center justify-center rounded-xl" style="width:42px;height:42px;background:var(--gco-blue-soft)"><app-icon name="megaphone" [size]="20"></app-icon></span><div class="flex-1"><h3 class="font-extrabold">Inscripciones abiertas del mes</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Plantilla genérica para enviar a todo Sistecrédito.</p></div></div>
      <div class="grid sm:grid-cols-2 gap-3 mt-4"><div><label class="text-xs font-bold">Mes</label><select class="w-full mt-1 px-3 py-2 rounded-lg border" [value]="month()" (change)="month.set($any($event.target).value)"><option *ngFor="let m of months" [value]="m">{{ m }}</option></select></div><div><label class="text-xs font-bold">Enlace directo a la app</label><input class="w-full mt-1 px-3 py-2 rounded-lg border" [value]="appLink()" (input)="appLink.set($any($event.target).value)" /></div></div>
      <div class="rounded-xl p-4 mt-4" style="background:var(--gco-surface-2)"><b>Asunto:</b> Inscripciones abiertas · Eventos For+ de {{ month() }}<p class="text-sm mt-2">Ya están abiertas las inscripciones para los eventos de For+ de {{ month() }}. Ingresa al calendario de la plataforma, consulta la programación y realiza tu inscripción.</p><a [href]="appLink()" class="inline-flex mt-3 px-4 py-2 rounded-lg text-white text-sm font-bold" style="background:var(--gco-green)">Ver calendario de eventos</a></div>
      <div class="flex justify-end mt-4"><app-btn (clicked)="sendGeneric()">Enviar a todo Sistecrédito</app-btn></div><p *ngIf="sent()" class="text-sm font-bold mt-3" style="color:var(--gco-green-dark)">Notificación genérica preparada para envío.</p>
    </section>
    <div style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-1)">
      <div class="p-3">
        <div *ngIf="!list().length" class="py-10 text-center text-sm" style="color:var(--gco-text-3)">Sin notificaciones para {{ roleLabel[role()] }}</div>
        <button *ngFor="let n of list()" type="button" (click)="store.markRead(n.id)" class="fx w-full text-left px-3 py-3 flex gap-3 rounded-[10px] hover:bg-[color:var(--gco-surface-2)]" [style.background]="n.leida ? 'transparent' : 'var(--gco-surface-2)'">
          <span class="inline-flex items-center justify-center rounded-[10px] shrink-0" style="width:34px;height:34px" [style.background]="n.fallida ? 'var(--gco-red-soft)' : n.requiereAccion ? 'var(--gco-amber-soft)' : 'var(--gco-blue-soft)'">
            <app-icon *ngIf="n.fallida" name="alert-circle" [size]="16" style="color:var(--gco-red)"></app-icon>
            <app-icon *ngIf="!n.fallida && n.requiereAccion" name="alert-triangle" [size]="16" style="color:#b98c00"></app-icon>
            <app-icon *ngIf="!n.fallida && !n.requiereAccion" name="info" [size]="16" style="color:var(--gco-blue)"></app-icon>
          </span>
          <span class="flex-1">
            <span class="flex items-center gap-2"><b class="text-sm">{{ n.titulo }}</b><span *ngIf="!n.leida" class="w-2 h-2 rounded-full" style="background:var(--gco-green)"></span></span>
            <span class="block text-xs mt-0.5" style="color:var(--gco-text-2)">{{ n.descripcion }}</span>
            <span *ngIf="n.requiereAccion" class="inline-block mt-1"><app-chip tone="amber">Requiere acción</app-chip></span>
          </span>
        </button>
      </div>
    </div>`,
})
export class NotificacionesComponent {
  roleLabel = ROLE_LABEL
  months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
  month = signal('Agosto')
  appLink = signal('/calendario')
  sent = signal(false)
  constructor(public store: GcoStore) {}
  role = computed(() => sel.role(this.store.state()))
  list = computed(() => sel.notifsFor(this.role())(this.store.state()))
  sendGeneric() { this.sent.set(true); setTimeout(() => this.sent.set(false), 3000) }
}
