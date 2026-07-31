import { Component, OnInit, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ActivatedRoute, Router } from '@angular/router'
import { GcoStore, sel } from '../core/store'
import {
  STEPS, cacheWorking, clearWorking, emptyEventModel, getPendingNew, missingForSend,
  modelFromEvent, nextEventId, readWorking, setPendingNew, toStorePayload, validateStep,
} from '../core/event-form'
import type { Errors, EventModel } from '../core/event-form'
import { BtnComponent, BtnSoftComponent, PageHeaderComponent, ModalComponent } from '../ui/ui'
import { IconComponent } from '../ui/icon.component'
import {
  EfBasicInfoComponent, EfAudienceComponent, EfScheduleComponent, EfCapacityComponent,
  EfReviewComponent, EfSummaryComponent,
} from './steps.component'

const CARD_STYLE = 'background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-1)'

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [
    CommonModule, BtnComponent, BtnSoftComponent, PageHeaderComponent, ModalComponent, IconComponent,
    EfBasicInfoComponent, EfAudienceComponent, EfScheduleComponent, EfCapacityComponent, EfReviewComponent, EfSummaryComponent,
  ],
  template: `
    <!-- No encontrado -->
    <ng-container *ngIf="notFound()">
      <app-page-header [crumbs]="['Inicio', 'Eventos', 'Editar']" title="Evento no encontrado" sub="El evento solicitado no existe o fue eliminado." />
      <section [attr.style]="cardStyle" class="p-8 text-center">
        <p class="text-sm mb-4" style="color:var(--gco-text-2)">No pudimos cargar el evento <b>{{ eventId }}</b>.</p>
        <app-btn icon="arrow-left" (clicked)="router.navigateByUrl('/mis-eventos')">Volver a mis eventos</app-btn>
      </section>
    </ng-container>

    <!-- Cargando -->
    <ng-container *ngIf="!notFound() && !model()">
      <app-page-header [title]="eventId ? 'Editar evento' : 'Nuevo evento'" sub="Cargando el asistente…" />
      <div class="grid xl:grid-cols-[1fr_320px] gap-5">
        <div class="h-96 rounded-[14px] animate-pulse" style="background:var(--gco-surface-2)"></div>
        <div class="hidden xl:block h-96 rounded-[14px] animate-pulse" style="background:var(--gco-surface-2)"></div>
      </div>
    </ng-container>

    <!-- Formulario -->
    <ng-container *ngIf="!notFound() && model() as m">
      <app-page-header
        [crumbs]="['Inicio', 'Eventos', eventId ? 'Editar evento' : 'Nuevo evento']"
        [title]="eventId ? 'Editar evento' : 'Nuevo evento'"
        [sub]="m.codigo + ' · ' + m.periodo + ' · Promueve ' + m.areaPrincipal">
        <span right class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full" style="background:var(--gco-surface-2);border:1px solid var(--gco-border);color:var(--gco-text-2)">
          <app-icon name="check" [size]="13" style="color:var(--gco-green-dark)" />{{ completeCount() }}/4 secciones completas
        </span>
      </app-page-header>

      <!-- Stepper -->
      <div class="mb-5 overflow-x-auto sc -mx-1 px-1">
        <ol class="flex items-center gap-1 min-w-max">
          <li *ngFor="let s of steps; let i = index" class="flex items-center">
            <button type="button" (click)="goto(s.n)" class="fx inline-flex items-center gap-2 rounded-[10px] px-2.5 py-2 transition-colors" [style.background]="s.n === step() ? 'var(--gco-navy)' : 'transparent'">
              <span class="inline-flex items-center justify-center rounded-full text-[11px] font-bold shrink-0" [style.width.px]="22" [style.height.px]="22"
                [style.background]="s.n === step() ? 'var(--gco-green)' : s.n < step() ? 'var(--gco-green-soft)' : 'var(--gco-surface-2)'"
                [style.color]="s.n === step() ? '#fff' : s.n < step() ? 'var(--gco-green-dark)' : 'var(--gco-text-3)'"
                [style.border]="s.n < step() ? 'none' : '1px solid var(--gco-border-strong)'">
                <app-icon *ngIf="s.n < step(); else num" name="check" [size]="12" [strokeWidth]="3" />
                <ng-template #num>{{ s.n }}</ng-template>
              </span>
              <span class="text-[12px] font-semibold hidden sm:inline" [style.color]="s.n === step() ? '#fff' : s.n < step() ? 'var(--gco-text)' : 'var(--gco-text-3)'">{{ s.short }}</span>
            </button>
            <span *ngIf="i < visibleSteps().length - 1" class="w-4 h-px mx-0.5" style="background:var(--gco-border-strong)"></span>
          </li>
        </ol>
      </div>

      <div class="grid xl:grid-cols-[1fr_320px] gap-5 items-start">
        <div>
          <section [attr.style]="cardStyle" class="fade">
            <div class="px-5 py-4 flex items-center gap-3" style="border-bottom:1px solid var(--gco-border)">
              <span class="inline-flex items-center justify-center rounded-[9px] text-[13px] font-bold text-white" [style.width.px]="30" [style.height.px]="30" style="background:var(--gco-green)">{{ step() }}</span>
              <div>
                <h3 class="font-bold tracking-tight" style="font-size:15.5px">{{ current().label }}</h3>
                <p class="text-[11.5px]" style="color:var(--gco-text-3)">Paso {{ visibleStepPosition() }} de {{ visibleSteps().length }}</p>
              </div>
            </div>
            <div class="p-5">
              <ef-basic-info *ngIf="step() === 1" [m]="m" [errors]="errors()" (patch)="applyPatch($event)" />
              <ef-capacity *ngIf="step() === 2" [m]="m" [errors]="errors()" (patch)="applyPatch($event)" />
              <ef-audience *ngIf="step() === 3" [m]="m" [errors]="errors()" (patch)="applyPatch($event)" />
              <ef-schedule *ngIf="step() === 4" [m]="m" [errors]="errors()" (patch)="applyPatch($event)" />
              <ef-review *ngIf="step() === 5" [m]="m" (goto)="goto($event)" />
            </div>
          </section>

          <div class="sticky bottom-0 mt-4 flex flex-wrap items-center gap-2 rounded-[14px] px-4 py-3" style="background:var(--gco-surface);border:1px solid var(--gco-border);box-shadow:var(--gco-sh-2);z-index:20">
            <app-btn-soft icon="x" [sm]="true" (clicked)="cancel()">Cancelar</app-btn-soft>
            <app-btn-soft icon="save" [sm]="true" (clicked)="saveDraft()">Guardar borrador</app-btn-soft>
            <div class="flex-1"></div>
            <app-btn-soft *ngIf="step() > 1" icon="arrow-left" [sm]="true" (clicked)="prev()">Anterior</app-btn-soft>
            <app-btn *ngIf="step() < 5" icon="arrow-right" [sm]="true" (clicked)="next()">Siguiente</app-btn>
            <app-btn *ngIf="step() >= 5" icon="send" [sm]="true" tone="green" (clicked)="send()">Enviar a For+</app-btn>
          </div>
        </div>

        <aside class="xl:sticky xl:top-4"><ef-summary [m]="m" /></aside>
      </div>

      <!-- Éxito -->
      <app-modal [open]="sent()" (closed)="router.navigateByUrl('/')" title="Evento enviado a For+" [w]="440" [hasFooter]="false">
        <div class="text-center py-2">
          <span class="inline-flex items-center justify-center rounded-full mb-3" [style.width.px]="56" [style.height.px]="56" style="background:var(--gco-green-soft)"><app-icon name="check-circle-2" [size]="28" style="color:var(--gco-green-dark)" /></span>
          <p class="text-sm" style="color:var(--gco-text-2)"><b style="color:var(--gco-text)">{{ m.nombre }}</b> quedó en estado <b>En revisión</b>. For+ recibió el correo de revisión y tú recibiste la confirmación del envío.</p>
        </div>
        <div class="flex justify-center gap-2 mt-4">
          <app-btn-soft (clicked)="router.navigateByUrl('/mis-eventos')">Ver mis eventos</app-btn-soft>
          <app-btn (clicked)="router.navigateByUrl('/')">Ir al inicio</app-btn>
        </div>
      </app-modal>
    </ng-container>

    <!-- Toast -->
    <div *ngIf="toast()" class="fixed left-1/2 -translate-x-1/2 bottom-6 z-50 pop flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-[13px] font-semibold text-white" style="background:var(--gco-navy);box-shadow:var(--gco-sh-pop)" role="status">
      <app-icon name="check-circle-2" [size]="15" style="color:var(--gco-green)" />{{ toast() }}
    </div>
  `,
})
export class EventFormComponent implements OnInit {
  cardStyle = CARD_STYLE
  steps = STEPS
  eventId?: string

  model = signal<EventModel | null>(null)
  step = signal(1)
  errors = signal<Errors>({})
  toast = signal<string | null>(null)
  sent = signal(false)
  notFound = signal(false)
  private toastTimer: any = null

  constructor(public store: GcoStore, public router: Router, private route: ActivatedRoute) {}

  ngOnInit() {
    this.eventId = this.route.snapshot.paramMap.get('id') || undefined
    this.store.hydrateFromStorage()
    const st = this.store.getState()
    const user = sel.user(st)
    if (this.eventId) {
      const ev = st.events.find((e) => e.id === this.eventId)
      if (!ev) {
        this.notFound.set(true)
        return
      }
      const working = readWorking(this.eventId)
      this.model.set(working ?? modelFromEvent(ev, user))
    } else {
      const pending = getPendingNew()
      const cached = pending ? readWorking(pending) : null
      if (pending && cached) {
        this.model.set(cached)
      } else {
        const id = nextEventId(st)
        const fresh = emptyEventModel(id, st.session.periodo, user)
        setPendingNew(id)
        this.model.set(fresh)
      }
    }
  }

  visibleSteps = computed(() => {
    const m = this.model()
    return m?.requiereInscripcion ? this.steps.filter((s) => s.n !== 3) : this.steps
  })
  visibleStepPosition = computed(() => Math.max(1, this.visibleSteps().findIndex((s) => s.n === this.step()) + 1))
  current = computed(() => this.steps.find((s) => s.n === this.step()) || this.steps[0])
  completeCount = computed(() => {
    const m = this.model()
    if (!m) return 0
    let done = 0
    for (let s = 1; s <= 4; s++) {
      if (s === 3 && m.requiereInscripcion) continue
      if (Object.keys(validateStep(s, m)).length === 0) done++
    }
    return done
  })

  flash(msg: string) {
    this.toast.set(msg)
    if (this.toastTimer) clearTimeout(this.toastTimer)
    this.toastTimer = setTimeout(() => this.toast.set(null), 2600)
  }

  applyPatch(patch: Partial<EventModel>) {
    const prev = this.model()
    if (!prev) return
    const next = { ...prev, ...patch }
    cacheWorking(next)
    this.model.set(next)
  }

  scrollTop() {
    const el = document.querySelector('main.sc')
    if (el) el.scrollTo({ top: 0, behavior: 'smooth' })
  }
  goto(target: number) {
    const m = this.model()
    this.step.set(m?.requiereInscripcion && target === 3 ? 4 : target)
    this.errors.set({})
    this.scrollTop()
  }
  next() {
    const m = this.model()
    if (!m) return
    const errs = validateStep(this.step(), m)
    this.errors.set(errs)
    if (Object.keys(errs).length) {
      this.flash('Revisa los campos marcados antes de continuar.')
      return
    }
    const current = this.step()
    this.step.set(current === 2 && m.requiereInscripcion ? 4 : Math.min(5, current + 1))
    this.scrollTop()
  }
  prev() {
    this.errors.set({})
    const m = this.model()
    const current = this.step()
    this.step.set(current === 4 && m?.requiereInscripcion ? 2 : Math.max(1, current - 1))
    this.scrollTop()
  }
  runValidateAll(): boolean {
    const m = this.model()
    if (!m) return false
    const missing = missingForSend(m)
    if (missing.length) {
      this.step.set(missing[0].step)
      this.errors.set(validateStep(missing[0].step, m))
      this.flash(`${missing.length} campo(s) por completar antes de enviar.`)
      return false
    }
    this.errors.set({})
    this.flash('Todo está completo y validado.')
    return true
  }
  saveDraft() {
    const m = this.model()
    if (!m) return
    this.store.saveEvent(toStorePayload(m), sel.user(this.store.getState()).id, true)
    this.flash('Borrador guardado. Puedes abandonar y continuar después.')
  }
  cancel() {
    const m = this.model()
    if (m) clearWorking(m.id)
    if (!this.eventId) setPendingNew(null)
    this.router.navigateByUrl('/mis-eventos')
  }
  send() {
    const m = this.model()
    if (!m) return
    if (!this.runValidateAll()) return
    this.store.saveEvent(toStorePayload(m), sel.user(this.store.getState()).id, false)
    clearWorking(m.id)
    if (!this.eventId) setPendingNew(null)
    this.sent.set(true)
  }
}
