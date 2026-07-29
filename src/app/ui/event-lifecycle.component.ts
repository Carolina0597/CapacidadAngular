import { Component, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import { getEventLifecycle, type GcoEvent } from '../core/domain'

const STEPS = ['Creado', 'Revisión', 'Aprobado', 'Publicación', 'Ejecución', 'Asistencia', 'Cierre']
const COLORS: Record<string, string> = {
  neutral: '#98A2B3', info: '#2F80ED', success: '#2EAA52', green: '#2EAA52',
  amber: '#D99B19', orange: '#E67E22', red: '#D92D20', purple: '#7F56D9', blue: '#2574A9',
}

@Component({
  selector: 'app-event-lifecycle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="compact ? 'mt-2 min-w-[260px]' : 'rounded-xl p-4'" [ngStyle]="compact ? {} : { border: '1px solid var(--gco-border)', background: 'var(--gco-surface-2)' }">
      <div *ngIf="!compact" class="flex items-start justify-between gap-4 mb-4">
        <div>
          <div class="text-xs font-bold uppercase tracking-wide" style="color:var(--gco-text-3)">Estado del evento</div>
          <div class="text-base font-extrabold mt-1">{{ life.principal }}{{ life.subestado ? ' · ' + life.subestado : '' }}</div>
        </div>
        <div class="text-xs font-semibold px-2.5 py-1 rounded-full" [style.background]="color + '18'" [style.color]="color">{{ life.nextAction }}</div>
      </div>
      <div class="flex items-start">
        <div *ngFor="let label of steps; let index = index" class="flex-1 min-w-0 relative">
          <div *ngIf="index < steps.length - 1" class="absolute top-[6px] left-1/2 right-[-50%] h-[2px]" [style.background]="isDone(index) ? 'var(--gco-green)' : 'var(--gco-border)'"></div>
          <div class="relative z-10 flex flex-col items-center text-center">
            <span class="w-3 h-3 rounded-full border-2"
              [style.background]="isDone(index) ? 'var(--gco-green)' : isCurrent(index) ? color : 'white'"
              [style.borderColor]="isDone(index) ? 'var(--gco-green)' : isCurrent(index) ? color : 'var(--gco-border-strong)'"></span>
            <span *ngIf="!compact" class="text-[10.5px] mt-2 leading-tight"
              [style.color]="isCurrent(index) ? color : isDone(index) ? 'var(--gco-green-dark)' : 'var(--gco-text-3)'"
              [style.fontWeight]="isCurrent(index) || isDone(index) ? 700 : 500">{{ label }}</span>
          </div>
        </div>
      </div>
      <div *ngIf="terminalAlternative" class="mt-3 rounded-lg px-3 py-2 text-xs font-semibold" [style.background]="color + '12'" [style.color]="color">{{ life.principal }}: {{ life.nextAction }}</div>
    </div>`,
})
export class EventLifecycleComponent {
  @Input() event!: GcoEvent
  @Input() attendanceCount = 0
  @Input() compact = false
  steps = STEPS
  get life() { return getEventLifecycle(this.event, this.attendanceCount) }
  get terminalAlternative() { return ['requiere_ajustes', 'rechazado', 'aplazado', 'cancelado'].includes(this.life.key) }
  get color() { return COLORS[this.life.tone] || COLORS['neutral'] }
  isDone(i: number) { return !this.terminalAlternative && i < this.life.step }
  isCurrent(i: number) { return !this.terminalAlternative && i === this.life.step }
}
