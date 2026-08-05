import { Component, EventEmitter, Input, Output, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { ACT, AREAS, CARGOS_DIRECTORIO, PEOPLE, USERS } from '../core/domain'
import {
  detectConflicts, hoursBetween, newSession, horasPersona, missingForSend, PRIORIDADES,
  saturacionPct, targetPopulation, totalDuration,
} from '../core/event-form'
import type { ApprovalGroup, Errors, EventModel, FormSession, PersonRow } from '../core/event-form'
import { ChipComponent } from '../ui/ui'
import { IconComponent } from '../ui/icon.component'
import { EF_FIELDS } from './fields.component'

type Patch = Partial<EventModel>

/* ============================ PASO 1 · Información ============================ */
@Component({
  selector: 'ef-basic-info',
  standalone: true,
  imports: [CommonModule, FormsModule, ...EF_FIELDS],
  template: `
    <div class="space-y-5">
      <ef-field label="Nombre del evento o espacio" [required]="true" [error]="errors['nombre']">
        <ef-text [value]="m.nombre" (valueChange)="patch.emit({ nombre: $event })" placeholder="Ej. Taller de liderazgo" [error]="!!errors['nombre']" />
      </ef-field>
      <ef-field label="Áreas promotoras" [required]="true" [error]="errors['areaPrincipal']" hint="Selecciona una o varias áreas de la compañía.">
        <select multiple class="in min-h-36" (change)="setAreas($event)"><option *ngFor="let a of areas" [value]="a" [selected]="areaValues().includes(a)">{{ a }}</option></select>
        <div class="text-[10px] mt-1" style="color:var(--gco-text-3)">Puedes seleccionar una o varias opciones con Ctrl (Windows) o Cmd (Mac).</div>
      </ef-field>
      <ef-grid>
        <ef-field label="Responsable del evento" [required]="true" [error]="errors['responsable']">
          <ef-select-input [value]="m.responsable" (valueChange)="patch.emit({ responsable: $event })" [options]="people" [error]="!!errors['responsable']" />
        </ef-field>
        <ef-field label="¿Es un evento obligatorio?">
          <ef-radio-cards [value]="m.obligatorioColaborador ? 'si' : 'no'" (valueChange)="patch.emit({ obligatorioColaborador: $event === 'si', obligatorioProceso: $event === 'si' })" [options]="siNo" />
        </ef-field>
      </ef-grid>
      <ef-field label="Tipo de actividad" [required]="true" [error]="errors['tipo']">
        <ef-radio-cards [value]="m.tipo" (valueChange)="setTipo($event)" [options]="tipoOptions" [cols]="2" />
      </ef-field>
      <ef-field *ngIf="m.tipo === 'otras'" label="¿Cuál es el otro tipo de actividad?" [required]="true" [error]="errors['tipoOtro']">
        <ef-text [value]="m.tipoOtro" (valueChange)="patch.emit({ tipoOtro: $event })" placeholder="Escribe el tipo de actividad" [error]="!!errors['tipoOtro']" />
      </ef-field>
      <ef-field *ngIf="m.tipo === 'otras'" label="Prioridad" [required]="true" hint="Para la categoría Otras debes definir manualmente la prioridad.">
        <ef-select-input [value]="m.prioridad" (valueChange)="patch.emit({ prioridad: $event })" [options]="prioridades" />
      </ef-field>
      <ef-field label="Descripción del evento o espacio" [required]="true" [error]="errors['descripcion']" hint="¿De qué se trata y qué temas impacta?">
        <ef-textarea [value]="m.descripcion" (valueChange)="patch.emit({ descripcion: $event, temas: $event })" [rows]="5" placeholder="Describe brevemente el evento y los temas que impacta." [error]="!!errors['descripcion']" />
      </ef-field>
    </div>`,
})
export class EfBasicInfoComponent {
  @Input() m!: EventModel
  @Input() errors: Errors = {}
  @Output() patch = new EventEmitter<Patch>()
  areas = AREAS
  people = PEOPLE
  siNo = [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }]
  tipoOptions = Object.entries(ACT).map(([value, [label, p]]) => ({ value, label, desc: `Prioridad automática: ${p}` }))
  areaValues = () => [this.m.areaPrincipal, ...this.m.areasAdicionales].filter(Boolean)
  prioridades = PRIORIDADES
  setAreas(event: Event) { const values=Array.from((event.target as HTMLSelectElement).selectedOptions).map(o=>o.value); this.patch.emit({areaPrincipal:values[0]||'',areasAdicionales:values.slice(1)}) }
  setTipo(v: string) {
    const suggested = v ? (ACT as any)[v][1] : ''
    this.patch.emit({ tipo: v as any, tipoOtro: v === 'otras' ? this.m.tipoOtro : '', prioridad: v === 'otras' ? this.m.prioridad : suggested })
  }
}

/* ============================ PASO 2 · Público ============================ */
@Component({
  selector: 'ef-audience',
  standalone: true,
  imports: [CommonModule, FormsModule, ...EF_FIELDS, EfPeopleSelectorRef()],
  template: `
    <div class="space-y-5">
      <ef-field label="Público" [required]="true" [error]="errors['scopes']" hint="Define a quiénes se invitará.">
        <ef-radio-cards [value]="m.scopes[0] || ''" (valueChange)="setScope($event)" [options]="scopeOpts" [cols]="2" />
      </ef-field>
      <ef-field *ngIf="m.scopes.includes('areas')" label="Departamentos o áreas específicas" hint="Lista proveniente del Directorio Activo simulado.">
        <ef-chip-select [values]="m.areasImpactadas" (valuesChange)="patch.emit({ areasImpactadas: $event })" [options]="areas" />
      </ef-field>
      <ef-field *ngIf="m.scopes.includes('cargos')" label="Roles o cargos" hint="Lista proveniente del Directorio Activo simulado.">
        <ef-chip-select [values]="m.cargos" (valuesChange)="patch.emit({ cargos: $event })" [options]="cargos" />
      </ef-field>
      <ef-people-selector *ngIf="m.scopes.includes('personas')" [m]="m" (patch)="patch.emit($event)" />
      <div *ngIf="!m.requiereInscripcion && validPeople().length > 0" class="rounded-xl p-4 space-y-4" style="background:var(--gco-blue-soft);border:1px solid var(--gco-border)">
        <div>
          <b class="text-sm">Permisos para invitados definidos</b>
          <p class="text-xs mt-1">Agrupa a las personas seleccionadas por área o cargo y asigna cada grupo al líder o aprobador correspondiente. Las solicitudes se enviarán únicamente después de que For+ apruebe el evento.</p>
        </div>
        <div class="rounded-lg bg-white border p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div><b>Configura los grupos que requieren aprobación</b><div class="mt-1" style="color:var(--gco-text-3)">Selecciona personas, asígnalas a un líder o aprobador y crea tantos grupos como necesites. Si nadie requiere aprobación, puedes continuar sin crear grupos.</div></div>
          <span class="rounded-full px-3 py-1 font-bold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">{{ groups().length }} grupo(s) configurado(s)</span>
        </div>
        <ng-container>
          <div class="grid sm:grid-cols-2 gap-3">
            <ef-field label="Filtrar por área"><select class="in" [(ngModel)]="approvalArea"><option value="todas">Todas</option><option *ngFor="let a of approvalAreas()" [value]="a">{{ a }}</option></select></ef-field>
            <ef-field label="Filtrar por cargo"><select class="in" [(ngModel)]="approvalCargo"><option value="todos">Todos</option><option *ngFor="let c of approvalCargos()" [value]="c">{{ c }}</option></select></ef-field>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="px-3 py-2 rounded-lg text-xs font-bold bg-white border" (click)="selectFiltered(true)">Seleccionar filtrados</button>
            <button type="button" class="px-3 py-2 rounded-lg text-xs font-bold bg-white border" (click)="selectFiltered(false)">Quitar selección</button>
          </div>
          <ef-field label="Personas del nuevo grupo" [error]="errors['gruposAprobacionInvitados']">
            <div class="grid sm:grid-cols-2 gap-2 max-h-64 overflow-auto pr-1">
              <label *ngFor="let p of filteredPeople()" class="flex items-center gap-2 rounded-lg border bg-white p-2 text-sm" [style.opacity]="isAssigned(p.correo) && !draftPeople.includes(p.correo) ? .55 : 1">
                <input type="checkbox" [disabled]="isAssigned(p.correo) && !draftPeople.includes(p.correo)" [checked]="draftPeople.includes(p.correo)" (change)="toggleDraftPerson(p.correo, $any($event.target).checked)" />
                <span><b>{{ p.nombre }}</b><span class="block text-xs">{{ p.cargo || 'Cargo no informado' }} · {{ p.area || 'Área no informada' }}</span><span *ngIf="isAssigned(p.correo) && !draftPeople.includes(p.correo)" class="block text-[10px]" style="color:var(--gco-text-3)">Ya pertenece a otro grupo</span></span>
              </label>
            </div>
          </ef-field>
          <div class="grid sm:grid-cols-2 gap-3">
            <ef-field label="Líderes o aprobadores del Directorio Activo">
              <select multiple class="in min-h-28" [value]="draftApprovers" (change)="setDraftApprovers($event)">
                <option *ngFor="let u of approverDirectory" [value]="u.correo">{{ u.nombre }} · {{ u.cargo }} · {{ u.correo }}</option>
              </select>
              <div class="text-[10px] mt-1" style="color:var(--gco-text-3)">Mantén presionada Ctrl (Windows) o Cmd (Mac) para seleccionar varios aprobadores.</div>
              <div class="flex flex-wrap gap-1 mt-2"><span *ngFor="let correo of draftApprovers" class="rounded-full px-2 py-1 text-[10px]" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">{{ approverName(correo) }}</span></div>
            </ef-field>
            <ef-field label="Nombre del grupo"><ef-text [value]="draftName" (valueChange)="draftName=$event" placeholder="Ej. Operaciones - turno mañana" /></ef-field>
          </div>
          <ef-field label="Instrucciones para la aprobación"><ef-textarea [value]="draftInstructions" (valueChange)="draftInstructions=$event" placeholder="Ej. Validar disponibilidad y autorizar asistencia." /></ef-field>
          <div class="flex gap-2">
            <button type="button" class="px-3 py-2 rounded-lg text-sm font-bold text-white" style="background:var(--gco-green)" (click)="saveGroup()">{{ editingId ? 'Guardar cambios' : '+ Agregar grupo de aprobación' }}</button>
            <button *ngIf="editingId" type="button" class="px-3 py-2 rounded-lg text-sm font-bold bg-white border" (click)="cancelEdit()">Cancelar edición</button>
          </div>
          <div *ngIf="groups().length" class="space-y-2">
            <div *ngFor="let g of groups()" class="rounded-lg bg-white border p-3 text-xs">
              <div class="flex justify-between gap-3">
                <div><b>{{ g.nombre }}</b><div class="mt-1">{{ g.personasCorreos.length }} persona(s) · {{ groupApprovers(g).length }} aprobador(es)</div><div class="mt-1" style="color:var(--gco-text-3)">{{ groupApprovers(g).join(' · ') }}</div><div class="mt-1" style="color:var(--gco-text-3)">{{ g.instrucciones }}</div></div>
                <div class="flex gap-2"><button type="button" class="font-bold" (click)="editGroup(g)">Editar</button><button type="button" class="font-bold" style="color:var(--gco-red)" (click)="deleteGroup(g.id)">Eliminar</button></div>
              </div>
              <div class="mt-2 flex flex-wrap gap-1"><span *ngFor="let correo of g.personasCorreos" class="rounded-full px-2 py-1" style="background:var(--gco-surface-2)">{{ personName(correo) }}</span></div>
            </div>
          </div>
        </ng-container>
      </div>

    </div>`,
})
export class EfAudienceComponent {
  @Input() m!: EventModel
  @Input() errors: Errors = {}
  @Output() patch = new EventEmitter<Patch>()
  areas = AREAS
  cargos = CARGOS_DIRECTORIO
  scopeOpts = [
    { value: 'todo', label: 'Todo Sistecrédito' },
    { value: 'areas', label: 'Áreas específicas' },
    { value: 'personas', label: 'Personas específicas' },
    { value: 'cargos', label: 'Cargos' },
  ]
  approverDirectory = Object.values(USERS).filter((u:any) => u.roles?.includes('lider') || u.permisos?.includes('Responder aprobaciones'))
  approvalArea = 'todas'
  approvalCargo = 'todos'
  draftName = ''
  draftApprovers: string[] = []
  draftInstructions = 'Validar disponibilidad y autorizar asistencia.'
  draftPeople: string[] = []
  editingId = ''
  groups = () => this.m.gruposAprobacionInvitados || []
  validPeople = () => this.m.personas.filter((p) => p.valido)
  approvalAreas = () => [...new Set(this.validPeople().map((p:any) => p.area).filter(Boolean))].sort()
  approvalCargos = () => [...new Set(this.validPeople().map((p:any) => p.cargo).filter(Boolean))].sort()
  filteredPeople = () => this.validPeople().filter((p:any) => (this.approvalArea === 'todas' || p.area === this.approvalArea) && (this.approvalCargo === 'todos' || p.cargo === this.approvalCargo))
  assignedEmails = () => new Set(this.groups().flatMap((g) => g.personasCorreos))
  isAssigned = (correo: string) => this.assignedEmails().has(correo)
  personName(correo: string) { return this.validPeople().find((p) => p.correo === correo)?.nombre || correo }
  setRequiresApproval(v: string) {
    const enabled = v === 'si'
    this.patch.emit({ requiereAprobacionInvitados: enabled, ...(enabled ? {} : { gruposAprobacionInvitados: [], personasAprobacionCorreos: [] }) })
    if (!enabled) this.cancelEdit()
  }
  toggleDraftPerson(correo: string, checked: boolean) {
    this.draftPeople = checked ? [...new Set([...this.draftPeople, correo])] : this.draftPeople.filter((x) => x !== correo)
  }
  selectFiltered(checked: boolean) {
    const available = this.filteredPeople().filter((p) => !this.isAssigned(p.correo) || this.draftPeople.includes(p.correo)).map((p) => p.correo)
    this.draftPeople = checked ? [...new Set([...this.draftPeople, ...available])] : this.draftPeople.filter((x) => !available.includes(x))
  }
  saveGroup() {
    if (!this.draftPeople.length || !this.draftApprovers.length) return
    const group: ApprovalGroup = { id: this.editingId || `GRP-${Date.now()}`, nombre: this.draftName.trim() || `Grupo ${this.groups().length + 1}`, correosAprobadores: [...this.draftApprovers], correoAprobador: this.draftApprovers[0], instrucciones: this.draftInstructions.trim() || 'Validar disponibilidad y autorizar asistencia.', personasCorreos: [...this.draftPeople] }
    const next = this.editingId ? this.groups().map((g) => g.id === this.editingId ? group : g) : [...this.groups(), group]
    this.patch.emit({ gruposAprobacionInvitados: next, personasAprobacionCorreos: [...new Set(next.flatMap((g) => g.personasCorreos))], correoAprobadorInvitados: (next[0]?.correosAprobadores || (next[0]?.correoAprobador ? [next[0].correoAprobador] : []))[0] || '', instruccionesAprobacionInvitados: next[0]?.instrucciones || '' })
    this.cancelEdit()
  }
  editGroup(g: ApprovalGroup) { this.editingId = g.id; this.draftName = g.nombre; this.draftApprovers = [...this.groupApprovers(g)]; this.draftInstructions = g.instrucciones; this.draftPeople = [...g.personasCorreos] }
  deleteGroup(id: string) {
    const next = this.groups().filter((g) => g.id !== id)
    this.patch.emit({ gruposAprobacionInvitados: next, personasAprobacionCorreos: [...new Set(next.flatMap((g) => g.personasCorreos))] })
    if (this.editingId === id) this.cancelEdit()
  }
  cancelEdit() { this.editingId = ''; this.draftName = ''; this.draftApprovers = []; this.draftInstructions = 'Validar disponibilidad y autorizar asistencia.'; this.draftPeople = [] }
  setDraftApprovers(event: Event) { this.draftApprovers = Array.from((event.target as HTMLSelectElement).selectedOptions).map((o) => o.value) }
  groupApprovers(g: ApprovalGroup) { return g.correosAprobadores || (g.correoAprobador ? [g.correoAprobador] : []) }
  approverName(correo: string) { const u:any = Object.values(USERS).find((x:any) => x.correo === correo); return u ? `${u.nombre} · ${u.correo}` : correo }
  setScope(value: string) {
    this.patch.emit({ scopes: [value], convocatoria: value === 'todo' ? 'abierta' : 'directa', publicoAbierto: value === 'todo' })
  }
}

/* ---- Selector de personas (Directorio Activo + carga Excel/CSV) ---- */
@Component({
  selector: 'ef-people-selector',
  standalone: true,
  imports: [CommonModule, ChipComponent, IconComponent, ...EF_FIELDS],
  template: `
    <div class="rounded-xl p-4 space-y-4" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">
      <div><div class="font-bold text-sm flex items-center gap-2"><app-icon name="user-plus" [size]="16" /> Seleccionar personas</div><p class="text-xs mt-1" style="color:var(--gco-text-3)">Puedes buscarlas en el Directorio Activo o adjuntar un Excel/CSV con los correos.</p></div>
      <ef-field label="Directorio Activo"><select multiple class="in min-h-40" (change)="setDirectoryPeople($event)"><option *ngFor="let p of people" [value]="p" [selected]="selected().includes(p)">{{ p }}</option></select><div class="text-[10px] mt-1" style="color:var(--gco-text-3)">Selecciona una o varias personas con Ctrl (Windows) o Cmd (Mac).</div></ef-field>
      <div class="flex flex-wrap gap-2">
        <button type="button" (click)="downloadTemplate()" class="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1" style="border:1px solid var(--gco-border);background:white"><app-icon name="download" [size]="14" /> Descargar plantilla Excel base</button>
        <button type="button" (click)="addDirectory()" [disabled]="!selected().length" class="px-3 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50" style="background:var(--gco-green)">Agregar seleccionados</button>
        <button type="button" (click)="fileRef.click()" class="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1" style="border:1px solid var(--gco-border);background:white"><app-icon name="upload" [size]="14" /> Adjuntar Excel/CSV</button>
        <input #fileRef class="hidden" type="file" accept=".xlsx,.xls,.csv,.txt" (change)="onFile($event)" />
      </div>
      <div *ngIf="notice()" class="text-xs rounded-lg p-2" style="background:var(--gco-blue-soft);color:var(--gco-blue)">{{ notice() }}</div>
      <ng-container *ngIf="m.personas.length">
        <div class="flex gap-2"><app-chip tone="green">{{ valid().length }} válidos</app-chip><app-chip *ngIf="invalid().length > 0" tone="red">{{ invalid().length }} con error</app-chip></div>
        <div class="max-h-52 overflow-auto rounded-lg" style="border:1px solid var(--gco-border)">
          <div *ngFor="let p of m.personas; let i = index" class="flex items-center gap-2 px-3 py-2 text-xs border-b">
            <div class="flex-1"><b>{{ p.nombre }}</b><div style="color:var(--gco-text-3)">{{ p.correo }}</div></div>
            <app-chip [tone]="p.valido ? 'green' : 'red'">{{ p.valido ? 'Válido' : p.error }}</app-chip>
            <button type="button" (click)="removePerson(i)"><app-icon name="x" [size]="14" /></button>
          </div>
        </div>
      </ng-container>
    </div>`,
})
export class EfPeopleSelectorComponent {
  @Input() m!: EventModel
  @Output() patch = new EventEmitter<Patch>()
  people = PEOPLE
  selected = signal<string[]>([])
  notice = signal('')
  valid = () => this.m.personas.filter((p) => p.valido)
  invalid = () => this.m.personas.filter((p) => !p.valido)

  setDirectoryPeople(event: Event) {
    const values = Array.from((event.target as HTMLSelectElement).selectedOptions).map((option) => option.value)
    this.selected.set(values)
  }

  downloadTemplate() {
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Personas"><Table><Column ss:Width="260"/><Row><Cell><Data ss:Type="String">Correo</Data></Cell></Row><Row><Cell><Data ss:Type="String"></Data></Cell></Row></Table></Worksheet></Workbook>`
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'Plantilla_personas_evento.xls'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  emailFor(name: string) {
    const user = Object.values(USERS).find((u) => u.nombre === name)
    if (user) return user.correo
    return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+/g, '.') + '@sistecredito.com'
  }
  addDirectory() {
    const map = new Map<string, PersonRow>(this.m.personas.map((p) => [p.correo, p]))
    this.selected().forEach((nombre) => {
      const user = Object.values(USERS).find((u) => u.nombre === nombre)
      const correo = user?.correo || this.emailFor(nombre)
      map.set(correo, {
        nombre: user?.nombre || nombre,
        correo,
        valido: true,
        error: '',
        area: user?.area || '',
        cargo: user?.cargo || ''
      })
    })
    this.patch.emit({ personas: Array.from(map.values()) })
    this.selected.set([])
    this.notice.set('Personas agregadas desde el Directorio Activo simulado.')
  }
  parseText(text: string) {
    const lines = text.split(/\r?\n/).filter(Boolean)
    const rows: PersonRow[] = lines.map((line) => {
      const parts = line.split(/[;,\t]/).map((x) => x.trim())
      const correo = (parts.find((x) => x.includes('@')) || '').toLowerCase()
      const nombre = parts.find((x) => !x.includes('@')) || correo
      const valido = /^[^\s@]+@sistecredito\.com$/i.test(correo)
      const user = Object.values(USERS).find((u) => u.correo.toLowerCase() === correo); return { nombre: user?.nombre || nombre, correo, valido, error: valido ? '' : 'Correo inválido o externo', area: user?.area || '', cargo: user?.cargo || '' }
    })
    const map = new Map<string, PersonRow>(this.m.personas.map((p) => [p.correo, p]))
    rows.forEach((r) => map.set(r.correo || `${r.nombre}-${Date.now()}`, r))
    this.patch.emit({ personas: Array.from(map.values()) })
  }
  importFile(file: File) {
    if (file.name.toLowerCase().endsWith('.xlsx')) {
      const sample = ['Laura Roldán', 'Mario Franco', 'Sandra Roldán'].map((nombre) => { const user = Object.values(USERS).find((u) => u.nombre === nombre); return { nombre, correo: this.emailFor(nombre), valido: true, error: '', area: user?.area || '', cargo: user?.cargo || '' } })
      const map = new Map<string, PersonRow>(this.m.personas.map((p) => [p.correo, p]))
      sample.forEach((p) => map.set(p.correo, p))
      this.patch.emit({ personas: Array.from(map.values()) })
      this.notice.set(`Excel "${file.name}" cargado en modo prototipo. En producción se leerán los correos reales del archivo.`)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      this.parseText(String(reader.result || ''))
      this.notice.set(`Archivo "${file.name}" procesado.`)
    }
    reader.readAsText(file)
  }
  onFile(ev: Event) {
    const input = ev.target as HTMLInputElement
    const f = input.files?.[0]
    if (f) this.importFile(f)
    input.value = ''
  }
  removePerson(i: number) {
    this.patch.emit({ personas: this.m.personas.filter((_, idx) => idx !== i) })
  }
}

/** Referencia diferida para permitir usar el selector dentro de Audience. */
function EfPeopleSelectorRef() {
  return EfPeopleSelectorComponent
}

/* ============================ PASO 3 · Programación ============================ */
@Component({
  selector: 'ef-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ...EF_FIELDS],
  template: `
    <div class="space-y-5">
      <ef-field label="Modalidad" [required]="true" [error]="errors['modalidad']">
        <ef-radio-cards [value]="m.modalidad" (valueChange)="setModalidad($event)" [options]="modalidadOpts" [cols]="3" />
      </ef-field>
      <ef-field label="¿El espacio requiere varias sesiones?" hint="Selecciona Sí para habilitar automáticamente una segunda sesión y agregar todas las que necesites.">
        <ef-radio-cards [value]="multi() ? 'si' : 'no'" (valueChange)="setMulti($event)" [options]="noSi" />
      </ef-field>
      <div class="space-y-3">
        <div *ngFor="let s of m.sesiones; let i = index" class="rounded-xl p-4" style="border:1px solid var(--gco-border)">
          <div class="flex justify-between mb-3"><b class="text-sm">{{ multi() ? 'Sesión ' + (i + 1) : 'Programación' }}</b><button *ngIf="multi() && m.sesiones.length > 1" type="button" (click)="removeSession(s.id)"><app-icon name="trash-2" [size]="15" /></button></div>
          <ef-grid [cols]="3">
            <ef-field label="Fecha" [required]="true" [error]="errors['s_' + i + '_fecha']"><ef-text type="date" [value]="s.fecha" (valueChange)="patchSession(s.id, { fecha: $event })" /></ef-field>
            <ef-field label="Hora inicio" [required]="true"><ef-text type="time" [value]="s.ini" (valueChange)="patchSession(s.id, { ini: $event })" /></ef-field>
            <ef-field label="Hora fin" [required]="true" [error]="errors['s_' + i + '_hora']"><ef-text type="time" [value]="s.fin" (valueChange)="patchSession(s.id, { fin: $event })" /></ef-field>
          </ef-grid>
          <ef-grid>
            <ef-field label="Duración"><ef-text [value]="hoursBetween(s.ini, s.fin) + ' horas'" [readOnly]="true" /></ef-field>
            <ef-field label="Lugar o plataforma"><ef-text [value]="s.lugar || s.plataforma" (valueChange)="patchSession(s.id, { lugar: $event, plataforma: $event })" placeholder="Auditorio, Teams, zona restaurativa o dirección" /></ef-field>
          </ef-grid>
        </div>
      </div>
      <button *ngIf="multi()" type="button" (click)="addSession()" class="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1" style="border:1px solid var(--gco-green);color:var(--gco-green-dark)"><app-icon name="plus" [size]="14" /> Agregar sesión</button>
      <div *ngIf="conflicts().length" class="rounded-xl p-4" style="background:var(--gco-red-soft);border:1px solid #fecaca">
        <div class="flex gap-2 text-sm font-extrabold" style="color:var(--gco-red)"><app-icon name="alert-triangle" [size]="17" /> Se detectaron {{ conflicts().length }} cruces en la programación</div>
        <p class="text-xs mt-1">Antes de continuar, revisa quién presenta el cruce, con cuál evento y si su participación es obligatoria o corresponde a una inscripción.</p>
        <div class="mt-3 grid gap-2"><div *ngFor="let c of conflicts()" class="rounded-lg bg-white p-3 text-xs" style="border:1px solid #fecaca"><b>{{ c.sesion }}</b><div class="mt-1">{{ c.detalle }}</div></div></div>
        <ef-toggle [checked]="m.crossAccepted" (checkedChange)="patch.emit({ crossAccepted: $event })" label="Continuar de todas formas" />
        <ef-textarea *ngIf="m.crossAccepted" [value]="m.crossJustification" (valueChange)="patch.emit({ crossJustification: $event })" placeholder="Justifica por qué se mantiene el horario" />
      </div>
      <div *ngIf="!conflicts().length && hasScheduled()" class="rounded-xl p-3 flex gap-2" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="17" /><div><b class="text-sm">Horario disponible</b><p class="text-xs mt-1">No se detectaron cruces con otros eventos ni con las personas invitadas seleccionadas.</p></div></div>
    </div>`,
})
export class EfScheduleComponent {
  @Input() m!: EventModel
  @Input() errors: Errors = {}
  @Output() patch = new EventEmitter<Patch>()
  hoursBetween = hoursBetween
  noSi = [{ value: 'no', label: 'No' }, { value: 'si', label: 'Sí' }]
  modalidadOpts = ['Presencial', 'Virtual', 'Híbrida'].map((x) => ({ value: x, label: x }))
  multi = () => this.m.estructura !== 'sesion_unica'
  setModalidad(v: string) { this.patch.emit({ modalidad: v, sesiones: this.m.sesiones.map((s) => ({ ...s, modalidad: v })) }) }
  conflicts = () => detectConflicts(this.m)
  hasScheduled = () => this.m.sesiones.some((s) => s.fecha && s.ini && s.fin)
  setMulti(v: string) {
    const wantsMultiple = v === 'si'
    const current = this.m.sesiones.length ? this.m.sesiones : [newSession(1)]
    const sessions = wantsMultiple
      ? (current.length >= 2 ? current : [...current, newSession(2)])
      : [current[0]]
    this.patch.emit({ estructura: wantsMultiple ? 'programa_secuencial' : 'sesion_unica', sesiones: sessions })
  }
  patchSession(id: string, p: Partial<FormSession>) {
    this.patch.emit({
      sesiones: this.m.sesiones.map((s) =>
        s.id === id
          ? { ...s, ...p, duracionCalculada: hoursBetween(p.ini ?? s.ini, p.fin ?? s.fin), duracionContabilizable: hoursBetween(p.ini ?? s.ini, p.fin ?? s.fin) }
          : s,
      ),
    })
  }
  removeSession(id: string) {
    this.patch.emit({ sesiones: this.m.sesiones.filter((x) => x.id !== id) })
  }
  addSession() {
    this.patch.emit({ sesiones: [...this.m.sesiones, newSession(this.m.sesiones.length + 1)] })
  }
}

/* ============================ PASO 4 · Cupos y apoyo ============================ */
@Component({
  selector: 'ef-capacity',
  standalone: true,
  imports: [CommonModule, FormsModule, ...EF_FIELDS],
  template: `
    <div class="space-y-5">
      <ef-grid>
        <ef-field label="¿Requiere cupos?"><ef-radio-cards [value]="m.requiereCupos ? 'si' : 'no'" (valueChange)="patch.emit({ requiereCupos: $event === 'si' })" [options]="siNo" /></ef-field>
        <ef-field *ngIf="m.requiereCupos" label="Cantidad de cupos disponibles" [required]="true" [error]="errors['cuposTotales']"><ef-text type="number" [value]="m.cuposTotales" (valueChange)="patch.emit({ cuposTotales: $event })" /></ef-field>
      </ef-grid>
      <ef-field label="¿Requiere inscripción?"><ef-radio-cards [value]="m.requiereInscripcion ? 'si' : 'no'" (valueChange)="patch.emit({ requiereInscripcion: $event === 'si' })" [options]="siNo" /></ef-field>

      <div class="rounded-xl p-4" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">
        <b class="text-sm">Correos que genera este flujo</b>
        <ul class="text-xs mt-2 space-y-1" style="color:var(--gco-text-2)">
          <li>• Al enviar: confirmación al área promotora y aviso a For+ para revisión.</li>
          <li>• Al aprobar For+: correo de decisión al área promotora.</li>
          <li *ngIf="!m.requiereInscripcion && m.requiereAprobacionInvitados">• Después de la aprobación de For+: solicitud formal al correo aprobador de las personas seleccionadas.</li>
        </ul>
      </div>

      <ef-field label="¿Requieres apoyo en la gestión de parte de For+?"><ef-radio-cards [value]="m.apoyoForPlus ? 'si' : 'no'" (valueChange)="patch.emit({ apoyoForPlus: $event === 'si' })" [options]="siNo" /></ef-field>
      <ef-field *ngIf="m.apoyoForPlus" label="Describe el apoyo requerido"><ef-textarea [value]="m.tipoApoyo" (valueChange)="patch.emit({ tipoApoyo: $event })" /></ef-field>

      <ef-group-title>Foto o pieza para la inscripción del evento</ef-group-title>
      <ef-field hint="Corresponde a la pieza promocional del evento, no a una foto del speaker.">
        <input type="file" accept=".png,.jpg,.jpeg,.pdf" class="w-full text-sm" (change)="onPieza($event)" />
        <div *ngIf="m.piezaEvento" class="mt-2 rounded-lg p-2 text-xs flex justify-between" style="background:var(--gco-green-soft)"><span>{{ m.piezaEvento.nombre }} · {{ (m.piezaEvento.tamano / 1024).toFixed(0) }} KB</span><button type="button" (click)="patch.emit({ piezaEvento: null, requierePieza: false })">Eliminar</button></div>
      </ef-field>
    </div>`,
})
export class EfCapacityComponent {
  @Input() m!: EventModel
  @Input() errors: Errors = {}
  @Output() patch = new EventEmitter<Patch>()
  siNo = [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }]
  onPieza(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0]
    if (!f) return
    this.patch.emit({
      requierePieza: true,
      piezaEvento: { id: `ATT-${Date.now()}`, nombre: f.name, tipo: f.type, tamano: f.size, fechaCarga: new Date().toISOString(), cargadoPor: this.m.responsable, estadoValidacion: 'valido' } as any,
      piezaEstado: 'Lista',
    })
  }
}

/* ============================ PASO 5 · Revisión ============================ */
@Component({
  selector: 'ef-review',
  standalone: true,
  imports: [CommonModule, ChipComponent, IconComponent],
  template: `
    <div class="space-y-4">
      <div class="rounded-xl p-4 flex gap-3" [style.background]="missing().length ? 'var(--gco-amber-soft)' : 'var(--gco-green-soft)'">
        <app-icon [name]="missing().length ? 'alert-triangle' : 'check-circle-2'" [size]="20" />
        <div><b>{{ missing().length ? missing().length + ' dato(s) por completar' : 'Evento listo para enviar' }}</b><p class="text-xs mt-1">{{ missing().length ? 'Completa únicamente los campos base marcados.' : 'For+ revisará y asignará el periodo al aprobar.' }}</p></div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div *ngFor="let kv of metrics()" class="rounded-xl p-3" style="background:var(--gco-surface-2)"><div class="text-[11px]" style="color:var(--gco-text-3)">{{ kv[0] }}</div><div class="font-extrabold text-lg">{{ kv[1] }}</div></div>
      </div>

      <section class="rounded-xl p-4" style="border:1px solid var(--gco-border)">
        <div class="flex justify-between mb-3"><h4 class="font-bold text-sm">1. Información del evento</h4><button type="button" (click)="goto.emit(1)" class="text-xs font-bold flex items-center gap-1" style="color:var(--gco-green-dark)"><app-icon name="pencil-line" [size]="13" />Editar</button></div>
        <div class="grid sm:grid-cols-2 gap-x-6"><div *ngFor="let kv of dl1()" class="flex justify-between gap-3 py-2 border-b text-xs"><span style="color:var(--gco-text-3)">{{ kv[0] }}</span><b class="text-right">{{ kv[1] || '—' }}</b></div></div>
      </section>
      <section *ngIf="!m.requiereInscripcion" class="rounded-xl p-4" style="border:1px solid var(--gco-border)">
        <div class="flex justify-between mb-3"><h4 class="font-bold text-sm">3. Público</h4><button type="button" (click)="goto.emit(3)" class="text-xs font-bold flex items-center gap-1" style="color:var(--gco-green-dark)"><app-icon name="pencil-line" [size]="13" />Editar</button></div>
        <div class="grid sm:grid-cols-2 gap-x-6"><div *ngFor="let kv of dl2()" class="flex justify-between gap-3 py-2 border-b text-xs"><span style="color:var(--gco-text-3)">{{ kv[0] }}</span><b class="text-right">{{ kv[1] || '—' }}</b></div></div>
      </section>
      <section class="rounded-xl p-4" style="border:1px solid var(--gco-border)">
        <div class="flex justify-between mb-3"><h4 class="font-bold text-sm">4. Programación y modalidad</h4><button type="button" (click)="goto.emit(4)" class="text-xs font-bold flex items-center gap-1" style="color:var(--gco-green-dark)"><app-icon name="pencil-line" [size]="13" />Editar</button></div>
        <div class="space-y-2"><div *ngFor="let s of m.sesiones; let i = index" class="grid sm:grid-cols-4 gap-2 rounded-lg p-3 text-xs" style="background:var(--gco-surface-2)"><b>{{ m.sesiones.length > 1 ? 'Sesión ' + (i + 1) : 'Fecha y hora' }}</b><span>{{ s.fecha || 'Sin fecha' }}</span><span>{{ s.ini }}–{{ s.fin }}</span><span>{{ hrs(s.ini, s.fin) }} h</span></div></div>
        <div class="mt-3"><app-chip [tone]="conflicts().length ? 'red' : 'green'">{{ conflicts().length ? conflicts().length + ' cruce(s) detectado(s)' : 'Sin cruces' }}</app-chip></div>
      </section>
      <section class="rounded-xl p-4" style="border:1px solid var(--gco-border)">
        <div class="flex justify-between mb-3"><h4 class="font-bold text-sm">2. Cupos, inscripción y apoyo</h4><button type="button" (click)="goto.emit(2)" class="text-xs font-bold flex items-center gap-1" style="color:var(--gco-green-dark)"><app-icon name="pencil-line" [size]="13" />Editar</button></div>
        <div class="grid sm:grid-cols-2 gap-x-6"><div *ngFor="let kv of dl4()" class="flex justify-between gap-3 py-2 border-b text-xs"><span style="color:var(--gco-text-3)">{{ kv[0] }}</span><b class="text-right">{{ kv[1] || '—' }}</b></div></div>
      </section>
    </div>`,
})
export class EfReviewComponent {
  @Input() m!: EventModel
  @Output() goto = new EventEmitter<number>()
  missing = () => missingForSend(this.m)
  conflicts = () => detectConflicts(this.m)
  hrs = (a: string, b: string) => {
    const [h1, m1] = a.split(':').map(Number)
    const [h2, m2] = b.split(':').map(Number)
    return Math.max(0, Math.round(((h2 * 60 + m2 - h1 * 60 - m1) / 60) * 100) / 100)
  }
  metrics = (): [string, string][] => {
    const hp = horasPersona(this.m)
    return [
      ['Duración', `${totalDuration(this.m)} h`],
      ['Sesiones', String(this.m.sesiones.length)],
      ['Público estimado', targetPopulation(this.m) ? String(targetPopulation(this.m)) : '—'],
      ['Horas-persona', hp ? hp.toLocaleString('es-CO') : '—'],
    ]
  }
  dl1 = (): [string, string][] => [
    ['Nombre', this.m.nombre],
    ['Áreas', [this.m.areaPrincipal, ...this.m.areasAdicionales].filter(Boolean).join(', ')],
    ['Responsable', this.m.responsable],
    ['Obligatorio', this.m.obligatorioColaborador ? 'Sí' : 'No'],
    ['Tipo', this.m.tipo === 'otras' ? this.m.tipoOtro || 'Otras' : this.m.tipo ? (ACT as any)[this.m.tipo][0] : ''],
    ['Prioridad automática', this.m.prioridad],
    ['Descripción', this.m.descripcion],
  ]
  dl2 = (): [string, string][] => [
    ['Modalidad', this.m.modalidad],
    ['Público', this.m.scopes[0] === 'todo' ? 'Todo Sistecrédito' : this.m.scopes[0] === 'areas' ? this.m.areasImpactadas.join(', ') : this.m.scopes[0] === 'cargos' ? this.m.cargos.join(', ') : `${this.m.personas.filter((p) => p.valido).length} personas seleccionadas`],
    ['Carga de personas', this.m.personas.length ? `${this.m.personas.filter((p) => p.valido).length} válidas · ${this.m.personas.filter((p) => !p.valido).length} con error` : 'No aplica'],
  ]
  dl4 = (): [string, string][] => [
    ['Requiere cupos', this.m.requiereCupos ? 'Sí' : 'No'],
    ['Cantidad', this.m.requiereCupos ? this.m.cuposTotales : 'No aplica'],
    ['Requiere inscripción', this.m.requiereInscripcion ? 'Sí' : 'No'],
    ['Lugar / plataforma', this.m.lugarPlataforma],
    ['Detalle', this.m.auditorio || this.m.enlace || this.m.sede || this.m.direccionExterna],
    ['Apoyo For+', this.m.apoyoForPlus ? this.m.tipoApoyo || 'Sí' : 'No'],
    ['Pieza', this.m.piezaEvento?.nombre || 'No adjunta'],
  ]
}

/* ============================ Resumen lateral ============================ */
const CONV: Record<string, string> = {
  abierta: 'Inscripción abierta',
  asignado: 'Público asignado',
  directa: 'Invitación directa',
  mixto: 'Mixto',
}

@Component({
  selector: 'ef-summary',
  standalone: true,
  imports: [CommonModule, ChipComponent, IconComponent],
  template: `
    <div class="space-y-4">
      <div class="rounded-[12px] p-4" style="background:var(--gco-navy);color:#fff">
        <div class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style="color:var(--gco-navy-muted)"><app-icon name="sparkles" [size]="13" /> Resumen del evento</div>
        <div class="mt-1.5 text-[15px] font-extrabold leading-tight text-balance">{{ m.nombre || 'Evento sin título' }}</div>
        <div class="mt-1 text-[11.5px]" style="color:var(--gco-navy-text)">{{ m.codigo }} · {{ m.periodo }}</div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          <span *ngIf="tipoLabel()" class="text-[10.5px] font-bold px-2 py-0.5 rounded-full" style="background:rgba(255,255,255,.14)">{{ tipoLabel() }}</span>
          <span *ngIf="m.prioridad" class="text-[10.5px] font-bold px-2 py-0.5 rounded-full" style="background:var(--gco-green)">{{ m.prioridad }}</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <ng-container *ngTemplateOutlet="metric; context:{ icon:'clock', label:'Duración total', value:dur() + ' h', highlight:false }" />
        <ng-container *ngTemplateOutlet="metric; context:{ icon:'', label:'Sesiones', value:strn(m.sesiones.length), highlight:false }" />
        <ng-container *ngTemplateOutlet="metric; context:{ icon:'', label:'Población', value:pob() ? strn(pob()) : '—', highlight:false }" />
        <ng-container *ngTemplateOutlet="metric; context:{ icon:'', label:'Horas-persona', value:hp() ? hp().toLocaleString('es-CO') : '—', highlight:true }" />
      </div>
      <ng-template #metric let-icon="icon" let-label="label" let-value="value" let-highlight="highlight">
        <div class="rounded-[10px] px-3 py-2.5" [style.background]="highlight ? 'var(--gco-green-soft)' : 'var(--gco-surface-2)'" [style.border]="'1px solid ' + (highlight ? 'var(--gco-green)' : 'var(--gco-border)')">
          <div class="flex items-center gap-1 text-[10.5px]" style="color:var(--gco-text-3)"><app-icon *ngIf="icon" [name]="icon" [size]="11" />{{ label }}</div>
          <div class="text-[16px] font-extrabold mt-0.5" [style.color]="highlight ? 'var(--gco-green-dark)' : 'var(--gco-text)'">{{ value }}</div>
        </div>
      </ng-template>

      <div class="rounded-[12px] px-4 py-2" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">
        <ng-container *ngTemplateOutlet="row; context:{ label:'Fecha', value:firstDate(), strong:true }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Modalidad', value:m.modalidad, strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Público', value:publico(), strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Convocatoria', value:conv(), strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Cupos', value:cupos(), strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Inscripción', value:m.requiereInscripcion ? 'Requerida' : 'No requiere', strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Áreas promotoras', value:areasLabel(), strong:false }" />
        <ng-container *ngTemplateOutlet="row; context:{ label:'Responsable', value:m.responsable, strong:false }" />
      </div>
      <ng-template #row let-label="label" let-value="value" let-strong="strong">
        <div class="flex items-baseline justify-between gap-3 py-1.5" style="border-bottom:1px dashed var(--gco-border)">
          <span class="text-[11.5px]" style="color:var(--gco-text-3)">{{ label }}</span>
          <span class="text-[12.5px] font-semibold text-right truncate max-w-[62%]" [style.color]="strong ? 'var(--gco-text)' : 'var(--gco-text-2)'">{{ value || '—' }}</span>
        </div>
      </ng-template>

      <div class="rounded-[12px] p-3.5" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">
        <div class="flex items-center justify-between mb-1.5"><span class="text-[11.5px] font-semibold" style="color:var(--gco-text-2)">Saturación estimada</span><app-chip [tone]="satTone()">{{ sat() }}% / mes-persona</app-chip></div>
        <div class="h-2 rounded-full overflow-hidden" style="background:var(--gco-border)"><div class="h-full rounded-full transition-all" [style.width.%]="minSat()" [style.background]="satBar()"></div></div>
        <p class="text-[10.5px] mt-1.5" style="color:var(--gco-text-3)">Sobre la capacidad mensual derivada del parámetro anual vigente administrado por For+.</p>
      </div>

      <div>
        <div class="text-[11px] font-bold uppercase tracking-wide mb-2" style="color:var(--gco-text-3)">Alertas</div>
        <div class="space-y-1.5">
          <div *ngIf="conflicts().length > 0" class="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] font-semibold" style="background:var(--gco-red-soft);color:var(--gco-red)"><app-icon name="alert-triangle" [size]="13" />{{ conflicts().length }} cruce{{ conflicts().length > 1 ? 's' : '' }} de horario{{ m.crossAccepted ? ' (aceptado)' : '' }}</div>
          <div *ngIf="m.requierePieza && m.piezaEstado !== 'Lista'" class="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] font-semibold" style="background:var(--gco-amber-soft);color:#9a7400"><app-icon name="alert-triangle" [size]="13" />Pieza de comunicación pendiente</div>
          <div *ngIf="!m.responsable" class="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] font-semibold" style="background:var(--gco-amber-soft);color:#9a7400"><app-icon name="alert-triangle" [size]="13" />Responsable sin asignar</div>
          <div *ngIf="missing().length > 0" class="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] font-semibold" style="background:var(--gco-amber-soft);color:#9a7400"><app-icon name="alert-triangle" [size]="13" />{{ missing().length }} campo{{ missing().length > 1 ? 's' : '' }} por completar</div>
          <div *ngIf="conflicts().length === 0 && missing().length === 0 && m.responsable" class="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] font-semibold" style="background:var(--gco-green-soft);color:var(--gco-green-dark)"><app-icon name="check-circle-2" [size]="13" />Listo para enviar a For+</div>
        </div>
      </div>
    </div>`,
})
export class EfSummaryComponent {
  @Input() m!: EventModel
  strn = (n: number) => String(n)
  dur = () => totalDuration(this.m)
  hp = () => horasPersona(this.m)
  pob = () => targetPopulation(this.m)
  conflicts = () => detectConflicts(this.m)
  missing = () => missingForSend(this.m)
  sat = () => saturacionPct(this.m)
  minSat = () => Math.min(this.sat(), 100)
  satTone = (): any => (this.sat() > 100 ? 'red' : this.sat() >= 71 ? 'amber' : 'green')
  satBar = () => (this.sat() > 100 ? 'var(--gco-red)' : this.sat() >= 71 ? 'var(--gco-amber)' : 'var(--gco-green)')
  tipoLabel = () => (this.m.tipo === 'otras' ? this.m.tipoOtro || 'Otras' : this.m.tipo ? (ACT as any)[this.m.tipo][0] : '')
  publico = () => (this.m.publicoAbierto ? 'Abierto' : 'Cerrado')
  conv = () => CONV[this.m.convocatoria] || ''
  cupos = () => (this.m.requiereCupos ? this.m.cuposTotales || 'Por definir' : 'Sin cupos')
  areasLabel = () => [this.m.areaPrincipal, ...this.m.areasAdicionales].filter(Boolean).join(', ')
  firstDate = () => {
    const fechas = this.m.sesiones.filter((s) => s.fecha).map((s) => s.fecha).sort()
    return fechas[0] || ''
  }
}
