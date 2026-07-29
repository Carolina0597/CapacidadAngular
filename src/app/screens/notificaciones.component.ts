import { Component, computed } from '@angular/core'
import { CommonModule } from '@angular/common'
import { IconComponent } from '../ui/icon.component'
import { PageHeaderComponent, ChipComponent } from '../ui/ui'
import { ROLE_LABEL } from '../core/domain'
import { GcoStore, sel } from '../core/store'

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CommonModule, IconComponent, PageHeaderComponent, ChipComponent],
  template: `
    <app-page-header [crumbs]="['Inicio','Notificaciones']" title="Notificaciones" sub="Generadas por el estado global de la aplicación."></app-page-header>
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
  constructor(public store: GcoStore) {}
  role = computed(() => sel.role(this.store.state()))
  list = computed(() => sel.notifsFor(this.role())(this.store.state()))
}
