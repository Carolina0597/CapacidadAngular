import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { seed, type Notification, type Role } from '../core/domain'
import { GcoStore, sel } from '../core/store'

function actionHref(n: Notification) {
  if (n.kind === 'aprobacion') return '/aprobaciones'
  if (n.rel?.startsWith('EVT')) return `/evento/${n.rel}`
  return '/solicitar-acceso'
}

@Component({
  selector: 'app-notif-drawer',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div *ngIf="open" class="fixed inset-0" style="z-index:50">
      <button class="absolute inset-0" style="background:rgba(2,6,23,.4)" (click)="closed.emit()"></button>
      <aside class="absolute right-0 top-0 h-full w-full sm:w-[540px] bg-white flex flex-col shadow-2xl">
        <div class="p-5 border-b flex items-center justify-between">
          <div class="flex items-center gap-3">
            <button *ngIf="selected()" (click)="selected.set(null)" aria-label="Volver"><app-icon name="arrow-left"></app-icon></button>
            <div>
              <h3 class="font-extrabold">{{ selected() ? 'Vista previa del correo' : 'Correos simulados del flujo' }}</h3>
              <p class="text-xs mt-1" style="color:var(--gco-text-3)">{{ selected() ? 'Así llegaría el mensaje al destinatario.' : 'Ejemplos y avisos que se enviarían por correo corporativo.' }}</p>
            </div>
          </div>
          <div class="flex gap-2">
            <button *ngIf="!selected()" (click)="markAll()" class="text-xs font-bold inline-flex items-center"><app-icon name="check-check" [size]="14" class="mr-1"></app-icon>Marcar todos</button>
            <button (click)="closed.emit()">✕</button>
          </div>
        </div>

        <div *ngIf="!selected(); else detail" class="flex-1 overflow-y-auto">
          <div class="sticky top-0 z-10 bg-white border-b p-3 flex gap-2">
            <button (click)="tab.set('mine')" class="px-3 py-2 rounded-lg text-xs font-bold" [style.background]="tab() === 'mine' ? 'var(--gco-navy)' : 'var(--gco-surface-2)'" [style.color]="tab() === 'mine' ? 'white' : 'var(--gco-text)'">Mis correos ({{ myEmails().length }})</button>
            <button (click)="tab.set('examples')" class="px-3 py-2 rounded-lg text-xs font-bold" [style.background]="tab() === 'examples' ? 'var(--gco-navy)' : 'var(--gco-surface-2)'" [style.color]="tab() === 'examples' ? 'white' : 'var(--gco-text)'">Todos los ejemplos ({{ templates.length }})</button>
          </div>
          <button *ngFor="let n of list()" class="w-full text-left p-4 border-b" [style.background]="n.leida ? 'white' : 'var(--gco-surface-2)'" (click)="pick(n)">
            <div class="flex gap-3">
              <span class="w-10 h-10 rounded-full grid place-items-center shrink-0" style="background:var(--gco-blue-soft)"><app-icon name="mail" [size]="18"></app-icon></span>
              <div class="flex-1 min-w-0">
                <div class="flex justify-between gap-3"><b class="text-sm">{{ n.asunto || n.titulo }}</b><span class="text-[10px] whitespace-nowrap">{{ n.fecha | date:'short' }}</span></div>
                <div class="text-xs mt-1">De: {{ n.remitente || 'Gestión de Capacidad Organizacional' }}</div>
                <div *ngIf="n.processOrder !== undefined && n.processOrder !== null" class="mt-2 text-[10px] font-bold" style="color:var(--gco-blue)">Paso {{ n.processOrder }} · {{ n.processLabel || 'Flujo del proceso' }}</div>
                <p class="text-sm mt-2 line-clamp-2">{{ n.preheader || n.descripcion }}</p>
                <div class="mt-2 text-[11px]" style="color:var(--gco-text-3)">Se activa cuando: {{ n.activador || 'ocurre esta acción en el flujo' }}</div>
              </div>
            </div>
          </button>
          <div *ngIf="!list().length" class="p-12 text-center text-sm">No hay correos simulados para este usuario.</div>
        </div>

        <ng-template #detail>
          <div class="flex-1 overflow-y-auto p-5 bg-slate-100">
            <article class="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div class="p-5 border-b"><div class="text-xl font-extrabold" style="color:var(--gco-navy)">siste<span style="color:var(--gco-green)">crédito</span> <span class="text-base">· For+</span></div></div>
              <div class="p-6">
                <h2 class="text-xl font-extrabold mb-4">{{ selected()!.asunto || selected()!.titulo }}</h2>
                <div class="text-xs space-y-1 mb-5" style="color:var(--gco-text-2)">
                  <div><b>De:</b> {{ selected()!.remitente || 'Gestión de Capacidad Organizacional' }}</div>
                  <div><b>Para:</b> {{ selected()!.destinatarioCorreo || user().correo }}</div>
                  <div><b>Asunto:</b> {{ selected()!.asunto || selected()!.titulo }}</div>
                </div>
                <div class="whitespace-pre-line text-sm leading-7">{{ selected()!.cuerpo || selected()!.descripcion }}</div>
                <button *ngIf="selected()!.rel" (click)="go(selected()!)" class="inline-flex mt-6 px-5 py-3 rounded-xl text-white font-bold" style="background:var(--gco-green)">{{ selected()!.ctaLabel || 'Abrir en la aplicación' }}</button>
                <div class="mt-8 pt-5 border-t text-xs" style="color:var(--gco-text-3)">Mensaje automático de Gestión de Capacidad Organizacional. No respondas a este correo.</div>
              </div>
            </article>
            <div class="mt-4 rounded-xl p-4 bg-white border text-xs"><b>Momento del flujo:</b> {{ selected()!.activador || 'Acción del proceso' }}</div>
          </div>
        </ng-template>
      </aside>
    </div>`,
})
export class NotifDrawerComponent {
  @Input() open = false
  @Input() role: Role = 'colaborador'
  @Output() closed = new EventEmitter<void>()

  selected = signal<Notification | null>(null)
  tab = signal<'mine' | 'examples'>('examples')
  templates = seed().notifications.filter((n) => n.esPlantilla).sort((a, b) => (a.processOrder ?? 9999) - (b.processOrder ?? 9999) || a.titulo.localeCompare(b.titulo))

  constructor(private store: GcoStore, private router: Router) {}

  user = computed(() => sel.user(this.store.state()))
  mine = computed(() => sel.notifsFor(this.role, this.user()?.correo)(this.store.state()))
  myEmails = computed(() => this.mine().filter((n) => !n.esPlantilla))
  list = computed(() => (this.tab() === 'mine' ? this.myEmails() : this.templates))

  pick(n: Notification) { this.store.markRead(n.id); this.selected.set(n) }
  markAll() { this.store.markAllRead(this.role, this.user()?.correo) }
  go(n: Notification) { this.closed.emit(); this.router.navigateByUrl(actionHref(n)) }
}
