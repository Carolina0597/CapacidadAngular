import { Component, EventEmitter, Input, Output } from '@angular/core'
import { CommonModule } from '@angular/common'
import { cx } from '../ui/ui'
import { IconComponent } from '../ui/icon.component'

/* ---- Tooltip informativo ---- */
@Component({
  selector: 'ef-info',
  standalone: true,
  imports: [IconComponent],
  template: `
    <span class="relative inline-flex items-center group align-middle">
      <app-icon name="help-circle" [size]="13" style="color:var(--gco-text-3)" />
      <span role="tooltip" class="pointer-events-none absolute left-1/2 bottom-full z-30 mb-1.5 w-52 -translate-x-1/2 rounded-[8px] px-2.5 py-1.5 text-[11px] leading-snug opacity-0 transition-opacity group-hover:opacity-100" style="background:var(--gco-navy);color:#fff;box-shadow:var(--gco-sh-pop)">{{ text }}</span>
    </span>`,
})
export class EfInfoComponent {
  @Input() text = ''
}

/* ---- Envoltura de campo ---- */
@Component({
  selector: 'ef-field',
  standalone: true,
  imports: [CommonModule, IconComponent, EfInfoComponent],
  template: `
    <div [class]="className">
      <label *ngIf="label" class="flex items-center gap-1.5 text-[12.5px] font-semibold mb-1.5" style="color:var(--gco-text)">
        {{ label }}
        <span *ngIf="required" style="color:var(--gco-red)">*</span>
        <ef-info *ngIf="tip" [text]="tip" />
      </label>
      <ng-content></ng-content>
      <p *ngIf="hint && !error" class="text-[11px] mt-1" style="color:var(--gco-text-3)">{{ hint }}</p>
      <p *ngIf="error" class="text-[11px] mt-1 flex items-center gap-1" style="color:var(--gco-red)"><app-icon name="alert-circle" [size]="11" />{{ error }}</p>
    </div>`,
})
export class EfFieldComponent {
  @Input() label?: string
  @Input() required = false
  @Input() hint?: string
  @Input() tip?: string
  @Input() error?: string
  @Input() className = ''
}

/* ---- Text / number / date / email ---- */
@Component({
  selector: 'ef-text',
  standalone: true,
  imports: [CommonModule],
  template: `
    <input [class]="cls()" [type]="type" [value]="value" [placeholder]="placeholder || ''" [disabled]="disabled" [readOnly]="readOnly"
      (input)="valueChange.emit($any($event.target).value)"
      [style.background]="readOnly ? 'var(--gco-surface-2)' : null" [style.color]="readOnly ? 'var(--gco-text-2)' : null" />`,
})
export class EfTextComponent {
  @Input() value = ''
  @Input() placeholder?: string
  @Input() type = 'text'
  @Input() error = false
  @Input() disabled = false
  @Input() readOnly = false
  @Output() valueChange = new EventEmitter<string>()
  cls = () => cx('in fx', this.error && 'err')
}

@Component({
  selector: 'ef-textarea',
  standalone: true,
  template: `
    <textarea [class]="cls()" [rows]="rows" [value]="value" [placeholder]="placeholder || ''"
      (input)="valueChange.emit($any($event.target).value)" style="resize:vertical;line-height:1.5"></textarea>`,
})
export class EfTextareaComponent {
  @Input() value = ''
  @Input() placeholder?: string
  @Input() rows = 3
  @Input() error = false
  @Output() valueChange = new EventEmitter<string>()
  cls = () => cx('in fx', this.error && 'err')
}

@Component({
  selector: 'ef-select-input',
  standalone: true,
  imports: [CommonModule],
  template: `
    <select [class]="cls()" [value]="value" (change)="valueChange.emit($any($event.target).value)">
      <option value="">{{ placeholder }}</option>
      <option *ngFor="let o of opts()" [value]="o.value">{{ o.label }}</option>
    </select>`,
})
export class EfSelectInputComponent {
  @Input() value = ''
  @Input() options: ({ value: string; label: string } | string)[] = []
  @Input() placeholder = 'Selecciona…'
  @Input() error = false
  @Output() valueChange = new EventEmitter<string>()
  cls = () => cx('in fx', this.error && 'err')
  opts = () => this.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
}


/* ---- Lista desplegable con selección múltiple ---- */
@Component({
  selector: 'ef-multi-select-dropdown',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="relative">
      <button type="button" class="in fx w-full flex items-center justify-between gap-3 text-left" (click)="open = !open" [attr.aria-expanded]="open">
        <span class="truncate" [style.color]="values.length ? 'var(--gco-text)' : 'var(--gco-text-3)'">{{ summary() }}</span>
        <app-icon name="chevron-down" [size]="16" [style.transform]="open ? 'rotate(180deg)' : 'none'" style="transition:transform .15s" />
      </button>
      <div *ngIf="open" class="absolute z-50 left-0 right-0 mt-1 rounded-xl border bg-white p-2" style="box-shadow:var(--gco-sh-pop);max-height:260px;overflow:auto">
        <label *ngFor="let o of normalized()" class="flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer hover:bg-slate-50">
          <input type="checkbox" class="mt-0.5" [checked]="values.includes(o.value)" (change)="toggle(o.value)" />
          <span class="min-w-0"><b class="block">{{ o.label }}</b><span *ngIf="o.description" class="block text-[11px]" style="color:var(--gco-text-3)">{{ o.description }}</span></span>
        </label>
        <div class="sticky bottom-0 bg-white pt-2 border-t mt-1 flex justify-between items-center gap-2">
          <button type="button" class="text-xs font-semibold px-2 py-1" (click)="clear()">Limpiar</button>
          <button type="button" class="rounded-lg px-3 py-1.5 text-xs font-bold text-white" style="background:var(--gco-green)" (click)="open=false">Listo</button>
        </div>
      </div>
      <div *ngIf="values.length" class="flex flex-wrap gap-1.5 mt-2">
        <span *ngFor="let v of values" class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px]" style="background:var(--gco-green-soft);color:var(--gco-green-dark)">{{ labelFor(v) }}<button type="button" (click)="remove(v)" aria-label="Quitar">×</button></span>
      </div>
    </div>`,
})
export class EfMultiSelectDropdownComponent {
  @Input() values: string[] = []
  @Input() options: ({ value: string; label: string; description?: string } | string)[] = []
  @Input() placeholder = 'Selecciona una o varias opciones'
  @Output() valuesChange = new EventEmitter<string[]>()
  open = false
  normalized = () => this.options.map(o => typeof o === 'string' ? ({value:o,label:o}) : o)
  labelFor(v: string) { return this.normalized().find(o => o.value === v)?.label || v }
  summary() { if (!this.values.length) return this.placeholder; if (this.values.length === 1) return this.labelFor(this.values[0]); return `${this.values.length} opciones seleccionadas` }
  toggle(v: string) { this.valuesChange.emit(this.values.includes(v) ? this.values.filter(x => x !== v) : [...this.values, v]) }
  remove(v: string) { this.valuesChange.emit(this.values.filter(x => x !== v)) }
  clear() { this.valuesChange.emit([]) }
}

/* ---- Interruptor booleano ---- */
@Component({
  selector: 'ef-toggle',
  standalone: true,
  imports: [CommonModule, EfInfoComponent],
  template: `
    <button type="button" (click)="checkedChange.emit(!checked)" class="fx w-full flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors"
      [style.border]="'1px solid ' + (checked ? 'var(--gco-green)' : 'var(--gco-border-strong)')" [style.background]="checked ? 'var(--gco-green-soft)' : 'var(--gco-surface)'" [attr.aria-pressed]="checked">
      <span class="relative inline-flex shrink-0 items-center rounded-full transition-colors" [style.width.px]="38" [style.height.px]="22" [style.background]="checked ? 'var(--gco-green)' : 'var(--gco-border-strong)'">
        <span class="absolute rounded-full bg-white transition-all" [style.width.px]="16" [style.height.px]="16" [style.top.px]="3" [style.left.px]="checked ? 19 : 3" style="box-shadow:0 1px 2px rgba(0,0,0,.2)"></span>
      </span>
      <span class="min-w-0">
        <span class="block text-[13px] font-semibold inline-flex items-center gap-1.5">{{ label }}<ef-info *ngIf="tip" [text]="tip" /></span>
        <span *ngIf="hint" class="block text-[11px]" style="color:var(--gco-text-3)">{{ hint }}</span>
      </span>
    </button>`,
})
export class EfToggleComponent {
  @Input() checked = false
  @Input() label = ''
  @Input() hint?: string
  @Input() tip?: string
  @Output() checkedChange = new EventEmitter<boolean>()
}

/* ---- Tarjetas tipo radio ---- */
@Component({
  selector: 'ef-radio-cards',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div [class]="cx('grid gap-2.5', gc())">
      <button *ngFor="let o of options" type="button" (click)="valueChange.emit(o.value)" class="fx text-left rounded-[10px] px-3.5 py-3 transition-colors"
        [style.border]="'1.5px solid ' + (value === o.value ? 'var(--gco-green)' : 'var(--gco-border-strong)')" [style.background]="value === o.value ? 'var(--gco-green-soft)' : 'var(--gco-surface)'">
        <span class="flex items-center justify-between gap-2">
          <span class="text-[13px] font-bold">{{ o.label }}</span>
          <span class="inline-flex items-center justify-center rounded-full shrink-0" [style.width.px]="18" [style.height.px]="18"
            [style.border]="'1.5px solid ' + (value === o.value ? 'var(--gco-green)' : 'var(--gco-border-strong)')" [style.background]="value === o.value ? 'var(--gco-green)' : 'transparent'">
            <app-icon *ngIf="value === o.value" name="check" [size]="12" [strokeWidth]="3" style="color:#fff" />
          </span>
        </span>
        <span *ngIf="o.desc" class="block text-[11.5px] mt-1 leading-snug" style="color:var(--gco-text-2)">{{ o.desc }}</span>
      </button>
    </div>`,
})
export class EfRadioCardsComponent {
  @Input() value = ''
  @Input() options: { value: string; label: string; desc?: string }[] = []
  @Input() cols: 1 | 2 | 3 = 2
  @Output() valueChange = new EventEmitter<string>()
  cx = cx
  gc = () => (this.cols === 1 ? 'grid-cols-1' : this.cols === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')
}

/* ---- Selección múltiple por chips ---- */
@Component({
  selector: 'ef-chip-select',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-wrap gap-2">
      <button *ngFor="let o of options" type="button" (click)="toggle(o)" class="fx inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors"
        [style.border]="'1px solid ' + (values.includes(o) ? 'var(--gco-green)' : 'var(--gco-border-strong)')" [style.background]="values.includes(o) ? 'var(--gco-green-soft)' : 'var(--gco-surface)'" [style.color]="values.includes(o) ? 'var(--gco-green-dark)' : 'var(--gco-text-2)'">
        <app-icon *ngIf="values.includes(o)" name="check" [size]="12" [strokeWidth]="3" />
        {{ o }}
      </button>
    </div>`,
})
export class EfChipSelectComponent {
  @Input() values: string[] = []
  @Input() options: string[] = []
  @Output() valuesChange = new EventEmitter<string[]>()
  toggle(o: string) {
    this.valuesChange.emit(this.values.includes(o) ? this.values.filter((v) => v !== o) : [...this.values, o])
  }
}

/* ---- Rejilla responsiva ---- */
@Component({
  selector: 'ef-grid',
  standalone: true,
  imports: [CommonModule],
  template: `<div [class]="cx('grid gap-4', gc())"><ng-content></ng-content></div>`,
})
export class EfGridComponent {
  @Input() cols: 1 | 2 | 3 = 2
  cx = cx
  gc = () => (this.cols === 1 ? 'grid-cols-1' : this.cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2')
}

/* ---- Subtítulo de grupo ---- */
@Component({
  selector: 'ef-group-title',
  standalone: true,
  imports: [CommonModule, EfInfoComponent],
  template: `<h4 class="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide mt-1 mb-1" style="color:var(--gco-text-3)"><ng-content></ng-content><ef-info *ngIf="tip" [text]="tip" /></h4>`,
})
export class EfGroupTitleComponent {
  @Input() tip?: string
}

export const EF_FIELDS = [
  EfInfoComponent, EfFieldComponent, EfTextComponent, EfTextareaComponent, EfSelectInputComponent,
  EfToggleComponent, EfRadioCardsComponent, EfChipSelectComponent, EfMultiSelectDropdownComponent, EfGridComponent, EfGroupTitleComponent,
]
