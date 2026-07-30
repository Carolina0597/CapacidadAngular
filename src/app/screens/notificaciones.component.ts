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
      <div class="flex items-start gap-3"><span class="inline-flex items-center justify-center rounded-xl" style="width:42px;height:42px;background:var(--gco-blue-soft)"><app-icon name="megaphone" [size]="20"></app-icon></span><div class="flex-1"><h3 class="font-extrabold">Crear comunicación organizacional</h3><p class="text-xs mt-1" style="color:var(--gco-text-3)">Simula el correo que For+ enviará por Microsoft 365. Define la pieza, el asunto y el público desde el Directorio Activo.</p></div></div>
      <div class="grid lg:grid-cols-2 gap-5 mt-5">
        <div class="space-y-4">
          <div><label class="text-xs font-bold">Asunto del mensaje *</label><input class="w-full mt-1 px-3 py-2.5 rounded-lg border" [value]="subject()" (input)="subject.set($any($event.target).value)" placeholder="Ej. Inscripciones abiertas · Eventos For+ de agosto" /></div>
          <div><label class="text-xs font-bold">Pieza gráfica *</label><label class="mt-1 flex items-center justify-center min-h-28 rounded-xl border-2 border-dashed cursor-pointer text-sm font-semibold" style="border-color:var(--gco-border-strong);background:var(--gco-surface-2)"><input type="file" accept="image/*" class="hidden" (change)="pickFile($event)" /><span>{{ fileName() || 'Adjuntar imagen o pieza gráfica' }}</span></label></div>
          <div><label class="text-xs font-bold">Mensaje</label><textarea rows="4" class="w-full mt-1 px-3 py-2.5 rounded-lg border" [value]="message()" (input)="message.set($any($event.target).value)"></textarea></div>
          <div><label class="text-xs font-bold">Enviar a *</label><select class="w-full mt-1 px-3 py-2.5 rounded-lg border bg-white" [value]="audience()" (change)="audience.set($any($event.target).value)"><option value="organizacion">Toda la organización</option><option value="roles">Roles o cargos</option><option value="departamentos">Departamentos</option><option value="personas">Personas específicas</option></select></div>
          <div *ngIf="audience()!=='organizacion'"><label class="text-xs font-bold">Selecciona {{ audience()==='roles'?'roles o cargos':audience()==='departamentos'?'departamentos':'personas' }}</label><div class="flex flex-wrap gap-2 mt-2"><button *ngFor="let op of audienceOptions()" type="button" (click)="toggleRecipient(op)" class="px-3 py-2 rounded-lg text-xs font-semibold" style="border:1px solid var(--gco-border)" [style.background]="recipients().includes(op)?'var(--gco-green-soft)':'white'">{{ op }}</button></div></div>
          <div class="flex justify-end"><app-btn icon="send" (clicked)="sendGeneric()">Preparar envío</app-btn></div><p *ngIf="sent()" class="text-sm font-bold" style="color:var(--gco-green-dark)">Comunicación preparada para {{ audienceLabel() }}.</p>
        </div>
        <div class="rounded-2xl p-4" style="background:var(--gco-surface-2)"><div class="text-[10px] uppercase font-bold" style="color:var(--gco-text-3)">Vista previa del correo</div><div class="mt-3 rounded-xl bg-white overflow-hidden" style="border:1px solid var(--gco-border)"><div class="h-36 flex items-center justify-center text-sm font-semibold" style="background:var(--gco-blue-soft)">{{ fileName() || 'Pieza gráfica del comunicado' }}</div><div class="p-4"><b>{{ subject() || 'Asunto del mensaje' }}</b><p class="text-sm mt-3 leading-6">{{ message() }}</p><a href="/calendario" class="inline-flex mt-4 px-4 py-2 rounded-lg text-white text-sm font-bold" style="background:var(--gco-green)">Ir al calendario de eventos</a><div class="text-[10px] mt-4" style="color:var(--gco-text-3)">Destinatarios: {{ audienceLabel() }}</div></div></div></div>
      </div>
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
  subject = signal('Inscripciones abiertas · Eventos For+ de agosto')
  message = signal('Ya están abiertas las inscripciones para los eventos de For+ del mes. Ingresa al calendario de la plataforma, consulta la programación y realiza tu inscripción.')
  fileName = signal('')
  audience = signal<'organizacion'|'roles'|'departamentos'|'personas'>('organizacion')
  recipients = signal<string[]>([])
  sent = signal(false)
  roles = ['Analista', 'Especialista', 'Coordinador', 'Líder', 'Director']
  departments = ['Tecnología', 'Operaciones', 'Riesgos', 'Gestión Humana', 'Comercial']
  people = ['Daniel Marín', 'Laura Roldán', 'Sandra Roldán', 'Mario Franco', 'Juliana González']
  constructor(public store: GcoStore) {}
  role = computed(() => sel.role(this.store.state()))
  list = computed(() => sel.notifsFor(this.role())(this.store.state()))
  audienceOptions() { return this.audience()==='roles' ? this.roles : this.audience()==='departamentos' ? this.departments : this.people }
  toggleRecipient(v: string) { this.recipients.update((x) => x.includes(v) ? x.filter((i) => i !== v) : [...x, v]) }
  audienceLabel() { if (this.audience()==='organizacion') return 'toda la organización'; return this.recipients().length ? this.recipients().join(', ') : 'sin destinatarios seleccionados' }
  pickFile(ev: Event) { const f = (ev.target as HTMLInputElement).files?.[0]; this.fileName.set(f?.name || '') }
  sendGeneric() { if (!this.subject().trim() || !this.fileName() || (this.audience()!=='organizacion' && !this.recipients().length)) return; this.sent.set(true); setTimeout(() => this.sent.set(false), 3000) }
}
