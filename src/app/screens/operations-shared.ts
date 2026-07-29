import { Component, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ModalComponent } from '../ui/ui'
import { CardComponent } from '../ui/ui'

export const inputStyle: any = { border: '1px solid var(--gco-border)', borderRadius: '9px', padding: '8px 10px', background: 'var(--gco-surface)', width: '100%' }

export const MONTH_META: [string, string][] = [
  ['01', 'Ene'], ['02', 'Feb'], ['03', 'Mar'], ['04', 'Abr'], ['05', 'May'], ['06', 'Jun'],
  ['07', 'Jul'], ['08', 'Ago'], ['09', 'Sep'], ['10', 'Oct'], ['11', 'Nov'], ['12', 'Dic'],
]
export const PERIOD_MONTH: Record<string, string> = { Enero: '01', Febrero: '02', Marzo: '03', Abril: '04', Mayo: '05', Junio: '06', Julio: '07', Agosto: '08', Septiembre: '09', Octubre: '10', Noviembre: '11', Diciembre: '12' }
export const PROMOTER_ANNUAL_GOALS: Record<string, number> = { Riesgos: 1, 'Riesgos Corporativos': 1, Cumplimiento: 1, SST: 55, Bienestar: 35, 'GIRO / Innovación': 20.5, Innovación: 20.5, 'Makers / Nexus': 16, 'Vía Jay / Agilismo': 16, 'Seguridad de la Información': 15, PDP: 11, 'Sostenibilidad y RS': 5, 'Sostenibilidad y RSE': 5, 'For+ / Formación': 60 }
export const palette = ['#2563eb', '#65a30d', '#f59e0b', '#7c3aed', '#0891b2', '#e11d48']

export const PERSONAL_HISTORY: Record<string, Record<string, { projected: number; executed: number; category: string }[]>> = {
  daniel: { '03': [{ projected: 2, executed: 2, category: 'Formación normativa' }], '04': [{ projected: 4, executed: 3, category: 'Formación corporativa' }], '05': [{ projected: 3, executed: 3, category: 'Bienestar' }], '06': [{ projected: 5, executed: 4, category: 'Formación voluntaria' }], '07': [{ projected: 4, executed: 2, category: 'Sensibilización' }], '08': [{ projected: 6, executed: 2, category: 'Formación corporativa' }], '09': [{ projected: 3, executed: 0, category: 'Experiencia' }], '10': [{ projected: 2, executed: 0, category: 'Asesoría' }] },
  alejandro: { '03': [{ projected: 3, executed: 3, category: 'Formación normativa' }], '04': [{ projected: 5, executed: 4, category: 'Formación corporativa' }], '05': [{ projected: 4, executed: 4, category: 'Desarrollo' }], '06': [{ projected: 3, executed: 2, category: 'Bienestar' }], '07': [{ projected: 6, executed: 5, category: 'Formación corporativa' }], '08': [{ projected: 7, executed: 3, category: 'Liderazgo' }], '09': [{ projected: 4, executed: 0, category: 'Experiencia' }], '10': [{ projected: 3, executed: 0, category: 'Asesoría' }] },
  carolina: { '03': [{ projected: 4, executed: 4, category: 'Formación corporativa' }], '04': [{ projected: 3, executed: 3, category: 'Sensibilización' }], '05': [{ projected: 5, executed: 4, category: 'Innovación' }], '06': [{ projected: 4, executed: 4, category: 'Formación voluntaria' }], '07': [{ projected: 6, executed: 5, category: 'Experiencia' }], '08': [{ projected: 7, executed: 3, category: 'Formación corporativa' }], '09': [{ projected: 5, executed: 0, category: 'Bienestar' }], '10': [{ projected: 4, executed: 0, category: 'Asesoría' }] },
  valeria: { '03': [{ projected: 3, executed: 3, category: 'Formación normativa' }], '04': [{ projected: 4, executed: 4, category: 'Formación corporativa' }], '05': [{ projected: 4, executed: 3, category: 'Sensibilización' }], '06': [{ projected: 5, executed: 4, category: 'Innovación' }], '07': [{ projected: 5, executed: 5, category: 'Experiencia' }], '08': [{ projected: 6, executed: 2, category: 'Formación corporativa' }], '09': [{ projected: 4, executed: 0, category: 'Asesoría' }] },
}

export const pct = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0)
export function eventHours(ev: any): number {
  if (ev?.sesiones?.length) { const total = ev.sesiones.reduce((sum: number, x: any) => sum + Number(x.duracionContabilizable || x.duracionCalculada || 0), 0); if (total > 0) return total }
  const m = ev?.model as any
  return Number(m?.duracionTotal || m?.duracion || 2) || 2
}
export function statusFor(value: number, target: number) {
  const occupation = pct(value, target)
  return occupation < 70 ? { label: 'Saludable', tone: 'green', message: 'Tienes margen para asumir nuevas actividades.' } : occupation < 90 ? { label: 'Preventivo', tone: 'amber', message: 'Antes de inscribirte, revisa cruces y prioridades.' } : occupation <= 110 ? { label: 'Alta ocupación', tone: 'orange', message: 'Tu agenda de aprendizaje está cerca del límite.' } : { label: 'Sobre capacidad', tone: 'red', message: 'Prioriza y valida nuevas actividades con tu líder.' }
}

@Component({ selector: 'app-kpi', standalone: true, imports: [CommonModule, CardComponent], template: `<app-card class="p-4" style="display:block"><div class="text-xs" style="color:var(--gco-text-3)">{{ label }}</div><div class="text-2xl font-extrabold mt-1">{{ value }}</div><div *ngIf="hint" class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ hint }}</div></app-card>` })
export class KpiComponent { @Input() label = ''; @Input() value: string | number = ''; @Input() hint?: string }

@Component({ selector: 'app-progress', standalone: true, imports: [CommonModule], template: `<div class="h-2.5 rounded-full overflow-hidden" style="background:var(--gco-surface-2)"><div class="h-full rounded-full transition-all" [style.width.%]="safe" style="background:linear-gradient(90deg,var(--gco-green),var(--gco-blue))"></div></div>` })
export class ProgressComponent { @Input() value = 0; get safe() { return Math.max(0, Math.min(100, Number.isFinite(this.value) ? this.value : 0)) } }

@Component({
  selector: 'app-calc-help', standalone: true, imports: [CommonModule, ModalComponent],
  template: `
    <ng-container *ngIf="mode; else popover">
      <app-modal [open]="!!open" (closed)="closedFn && closedFn()" title="¿Cómo se calcula esta radiografía?" [w]="620" [hasFooter]="false">
        <div class="space-y-4 text-sm">
          <ng-container *ngIf="mode === 'personal'"><p>La radiografía combina los eventos donde estás <b>inscrito, invitado o con cupo aprobado</b> y la asistencia realmente registrada.</p>
            <div class="grid sm:grid-cols-2 gap-3"><div *ngFor="let it of personalItems" class="rounded-xl border p-3"><b>{{ it[0] }}</b><p class="mt-1 text-xs" style="color:var(--gco-text-2)">{{ it[1] }}</p></div></div></ng-container>
          <ng-container *ngIf="mode === 'promoter'"><p>La vista del equipo promotor compara la <b>meta anual de horas</b> con las horas programadas y ejecutadas por los eventos creados por el área.</p><ul class="list-disc pl-5 space-y-2"><li>Horas programadas: duración de los eventos aprobados o publicados.</li><li>Horas ejecutadas: duración de eventos que ya tienen asistencia registrada.</li><li>Cumplimiento de asistencia: asistentes confirmados ÷ personas invitadas o aprobadas.</li><li>Cobertura: personas alcanzadas ÷ público objetivo.</li></ul></ng-container>
          <p *ngIf="mode === 'team'">La salud del equipo suma las horas comprometidas de sus integrantes, identifica concentración por programa y permite filtrar la radiografía individual de cada talento.</p>
          <div class="rounded-xl p-3 text-xs" style="background:var(--gco-blue-soft)">En el prototipo, los datos históricos se combinan con los eventos e inscripciones simulados del store para mostrar el comportamiento mensual completo.</div>
        </div>
      </app-modal>
    </ng-container>
    <ng-template #popover>
      <details class="relative"><summary class="cursor-pointer list-none rounded-lg border px-3 py-2 text-xs font-bold" style="background:var(--gco-surface-2)">{{ title }}</summary><div class="absolute right-0 z-20 mt-2 w-80 rounded-xl border bg-white p-4 shadow-xl"><ul class="list-disc space-y-2 pl-4 text-xs"><li *ngFor="let item of items">{{ item }}</li></ul></div></details>
    </ng-template>`,
})
export class CalcHelpComponent {
  @Input() open = false
  @Input() mode?: 'personal' | 'promoter' | 'team'
  @Input() title = '¿Cómo se mide?'
  @Input() items: string[] = []
  @Input() closedFn?: () => void
  personalItems = [['Horas proyectadas', 'Duración de los eventos inscritos o invitados en el periodo.'], ['Horas comprometidas', 'Horas de eventos con cupo confirmado o asistencia obligatoria.'], ['Horas ejecutadas', 'Minutos de asistencia confirmados, convertidos a horas.'], ['Cumplimiento', 'Horas ejecutadas ÷ horas proyectadas.'], ['Disponibilidad', 'Capacidad objetivo menos horas comprometidas.'], ['Tendencia', 'Comparación mensual entre lo proyectado y lo realmente consumido.']]
}
