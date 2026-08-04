import { Component, EventEmitter, Input, Output } from '@angular/core'
import { CommonModule, Location } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { IconComponent } from './icon.component'
import type { Tone } from '../core/domain'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

const TONE: Record<string, [string, string]> = {
  success: ['var(--gco-green-dark)', 'var(--gco-green-soft)'],
  green: ['var(--gco-green-dark)', 'var(--gco-green-soft)'],
  info: ['var(--gco-blue)', 'var(--gco-blue-soft)'],
  blue: ['var(--gco-blue)', 'var(--gco-blue-soft)'],
  amber: ['#9a7400', 'var(--gco-amber-soft)'],
  orange: ['#b5641a', 'var(--gco-orange-soft)'],
  red: ['#b5352c', 'var(--gco-red-soft)'],
  purple: ['var(--gco-purple)', 'var(--gco-purple-soft)'],
  neutral: ['var(--gco-text-2)', '#eef1f5'],
}

/* ---- Card ---- */
@Component({
  selector: 'app-card',
  standalone: true,
  template: `<ng-content></ng-content>`,
  host: {
    '[style.background]': "'var(--gco-surface)'",
    '[style.border]': "'1px solid var(--gco-border)'",
    '[style.borderRadius]': "'var(--gco-r-lg)'",
    '[style.boxShadow]': "'var(--gco-sh-1)'",
    '[style.display]': "'block'",
  },
})
export class CardComponent {}

/* ---- Chip ---- */
@Component({
  selector: 'app-chip',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
          [style.color]="fg" [style.background]="bg">
      <app-icon *ngIf="icon" [name]="icon" [size]="12" [strokeWidth]="2.4"></app-icon>
      <ng-content></ng-content>
    </span>`,
})
export class ChipComponent {
  @Input() tone: Tone | string = 'neutral'
  @Input() icon?: string
  get fg() { return (TONE[this.tone] || TONE['neutral'])[0] }
  get bg() { return (TONE[this.tone] || TONE['neutral'])[1] }
}

/* ---- StatusChip ---- */
@Component({
  selector: 'app-status-chip',
  standalone: true,
  imports: [ChipComponent],
  template: `<app-chip [tone]="entry[1]">{{ entry[0] }}</app-chip>`,
})
export class StatusChipComponent {
  @Input() map: Record<string, [string, Tone]> = {}
  @Input() k = ''
  get entry(): [string, Tone] { return this.map[this.k] || ['—', 'neutral'] }
}

/* ---- Botón sólido ---- */
@Component({
  selector: 'app-btn',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <button [type]="type" (click)="clicked.emit()" [disabled]="disabled"
      [class]="'fx inline-flex items-center justify-center gap-2 font-bold text-white rounded-[10px] disabled:opacity-50 ' + (sm ? 'text-xs px-3 py-2 ' : 'text-sm px-4 py-2.5 ') + (full ? 'w-full' : '')"
      [style.background]="bg">
      <app-icon *ngIf="icon" [name]="icon" [size]="sm ? 14 : 16"></app-icon>
      <ng-content></ng-content>
    </button>`,
})
export class BtnComponent {
  @Input() icon?: string
  @Input() tone: 'green' | 'navy' | 'red' | 'purple' = 'green'
  @Input() full = false
  @Input() disabled = false
  @Input() sm = false
  @Input() type: 'button' | 'submit' = 'button'
  @Output() clicked = new EventEmitter<void>()
  get bg() { return { green: 'var(--gco-green)', navy: 'var(--gco-navy)', red: 'var(--gco-red)', purple: 'var(--gco-purple)' }[this.tone] }
}

/* ---- Botón suave ---- */
@Component({
  selector: 'app-btn-soft',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <button type="button" (click)="clicked.emit()"
      [class]="'fx inline-flex items-center justify-center gap-2 font-semibold rounded-[10px] ' + (sm ? 'text-xs px-3 py-2 ' : 'text-sm px-4 py-2.5 ') + (full ? 'w-full' : '')"
      style="background:var(--gco-surface);border:1px solid var(--gco-border-strong);color:var(--gco-text)">
      <app-icon *ngIf="icon" [name]="icon" [size]="sm ? 14 : 16"></app-icon>
      <ng-content></ng-content>
    </button>`,
})
export class BtnSoftComponent {
  @Input() icon?: string
  @Input() full = false
  @Input() sm = false
  @Output() clicked = new EventEmitter<void>()
}

/* ---- Bloque de sección con encabezado ---- */
@Component({
  selector: 'app-block',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section class="fade" style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-1)">
      <div class="flex items-center gap-3 px-5 py-4" style="border-bottom:1px solid var(--gco-border)">
        <span class="inline-flex items-center justify-center rounded-[9px]" [style.width.px]="34" [style.height.px]="34" [style.background]="chipBg">
          <app-icon [name]="icon" [size]="17" [strokeWidth]="2" [style.color]="chipFg"></app-icon>
        </span>
        <div>
          <h3 class="font-bold tracking-tight" style="font-size:15px">{{ title }}</h3>
          <p *ngIf="sub" class="text-xs mt-0.5" style="color:var(--gco-text-3)">{{ sub }}</p>
        </div>
      </div>
      <div class="p-5"><ng-content></ng-content></div>
    </section>`,
})
export class BlockComponent {
  @Input() icon = 'gauge'
  @Input() title = ''
  @Input() sub?: string
  @Input() tone: 'navy' | 'purple' = 'navy'
  get chipBg() { return this.tone === 'purple' ? 'var(--gco-purple-soft)' : 'var(--gco-green-soft)' }
  get chipFg() { return this.tone === 'purple' ? 'var(--gco-purple)' : 'var(--gco-green-dark)' }
}

/* ---- Encabezado de página ---- */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4 mb-5">
      <div>
        <button *ngIf="!hideBack" type="button" (click)="back()" class="fx inline-flex items-center gap-1.5 text-xs font-semibold mb-2" style="color:var(--gco-text-2)">
          <app-icon name="arrow-left" [size]="14"></app-icon> Volver
        </button>
        <nav *ngIf="crumbs?.length" class="flex items-center gap-1.5 text-xs mb-1.5" style="color:var(--gco-text-3)">
          <span *ngFor="let c of crumbs; let i = index" class="inline-flex items-center gap-1.5">
            <app-icon *ngIf="i > 0" name="chevron-right" [size]="12"></app-icon>
            <span [style.color]="i === crumbs!.length - 1 ? 'var(--gco-text-2)' : 'var(--gco-text-3)'" [style.fontWeight]="i === crumbs!.length - 1 ? 600 : 400">{{ c }}</span>
          </span>
        </nav>
        <h1 class="font-extrabold tracking-tight" style="font-size:26px">{{ title }}</h1>
        <p *ngIf="sub" class="text-sm mt-1" style="color:var(--gco-text-2)">{{ sub }}</p>
      </div>
      <div class="flex items-center gap-2 flex-wrap"><ng-content select="[right]"></ng-content></div>
    </div>`,
})
export class PageHeaderComponent {
  @Input() crumbs?: string[]
  @Input() title = ''
  @Input() sub?: string
  @Input() hideBack = false
  constructor(private location: Location) {}
  back() { this.location.back() }
}

/* ---- Modal ---- */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="fixed inset-0 flex items-center justify-center p-4" style="z-index:60">
      <div class="absolute inset-0" style="background:rgba(16,24,40,.45)" (click)="closed.emit()"></div>
      <div class="relative w-full pop" [style.maxWidth.px]="w" style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-pop)">
        <div class="flex items-center justify-between px-5 py-4" style="border-bottom:1px solid var(--gco-border)">
          <h3 class="font-bold" style="font-size:16px">{{ title }}</h3>
          <button type="button" (click)="closed.emit()" class="fx p-1">✕</button>
        </div>
        <div class="p-5"><ng-content></ng-content></div>
        <div *ngIf="hasFooter" class="flex justify-end gap-2 px-5 py-4" style="border-top:1px solid var(--gco-border)">
          <ng-content select="[footer]"></ng-content>
        </div>
      </div>
    </div>`,
})
export class ModalComponent {
  @Input() open = false
  @Input() title = ''
  @Input() w = 480
  @Input() hasFooter = true
  @Output() closed = new EventEmitter<void>()
}

/* ---- Estado vacío / error inline ---- */
@Component({
  selector: 'app-inline-error',
  standalone: true,
  imports: [IconComponent],
  template: `<span class="text-xs flex items-center gap-1" style="color:var(--gco-red)"><app-icon name="alert-circle" [size]="12"></app-icon><ng-content></ng-content></span>`,
})
export class InlineErrorComponent {}

/* ============================================================================
 * PRIMITIVOS DE FORMULARIO
 * ========================================================================== */
@Component({
  selector: 'app-label',
  standalone: true,
  template: `<label class="block text-[12.5px] font-semibold mb-1.5" style="color:var(--gco-text)"><ng-content></ng-content><span *ngIf="required" style="color:var(--gco-red)"> *</span></label>`,
  imports: [CommonModule],
})
export class LabelComponent { @Input() required = false }

@Component({
  selector: 'app-text-input',
  standalone: true,
  imports: [FormsModule],
  template: `<input [type]="type" [ngModel]="value" (ngModelChange)="valueChange.emit($event)" [placeholder]="placeholder || ''" class="w-full px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2fa24c]/40" style="background:var(--gco-surface);border:1px solid var(--gco-border-strong);border-radius:10px;color:var(--gco-text)" />`,
})
export class TextInputComponent {
  @Input() value = ''
  @Input() placeholder?: string
  @Input() type = 'text'
  @Output() valueChange = new EventEmitter<string>()
}

@Component({
  selector: 'app-text-area',
  standalone: true,
  imports: [FormsModule],
  template: `<textarea [ngModel]="value" (ngModelChange)="valueChange.emit($event)" [placeholder]="placeholder || ''" [rows]="rows" class="w-full px-3 py-2 text-sm outline-none resize-y leading-relaxed" style="background:var(--gco-surface);border:1px solid var(--gco-border-strong);border-radius:10px;color:var(--gco-text)"></textarea>`,
})
export class TextAreaComponent {
  @Input() value = ''
  @Input() placeholder?: string
  @Input() rows = 3
  @Output() valueChange = new EventEmitter<string>()
}

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <select [ngModel]="value" (ngModelChange)="valueChange.emit($event)" class="w-full px-3 py-2 text-sm outline-none" style="background:var(--gco-surface);border:1px solid var(--gco-border-strong);border-radius:10px;color:var(--gco-text)">
      <option *ngIf="placeholder" value="">{{ placeholder }}</option>
      <option *ngFor="let o of options" [value]="o">{{ o }}</option>
    </select>`,
})
export class SelectComponent {
  @Input() value = ''
  @Input() options: string[] = []
  @Input() placeholder?: string
  @Output() valueChange = new EventEmitter<string>()
}

@Component({
  selector: 'app-check-item',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <button type="button" (click)="toggle.emit()" class="fx w-full flex items-start gap-2.5 p-2.5 rounded-[10px] text-left"
      [style.border]="'1.5px solid ' + (checked ? 'var(--gco-green)' : 'var(--gco-border)')" [style.background]="checked ? 'var(--gco-green-soft)' : 'var(--gco-surface)'">
      <span class="inline-flex items-center justify-center rounded-[6px] shrink-0 mt-0.5" [style.width.px]="18" [style.height.px]="18"
        [style.background]="checked ? 'var(--gco-green)' : 'var(--gco-surface)'" [style.border]="'1.5px solid ' + (checked ? 'var(--gco-green)' : 'var(--gco-border-strong)')">
        <app-icon *ngIf="checked" name="check" [size]="12" [strokeWidth]="3" style="color:#fff"></app-icon>
      </span>
      <span class="min-w-0">
        <span class="block text-[13px] font-semibold">{{ label }}</span>
        <span *ngIf="desc" class="block text-[11.5px] mt-0.5" style="color:var(--gco-text-3)">{{ desc }}</span>
      </span>
    </button>`,
})
export class CheckItemComponent {
  @Input() checked = false
  @Input() label = ''
  @Input() desc?: string
  @Output() toggle = new EventEmitter<void>()
}

/** Conjunto de todas las primitivas UI, para importar cómodamente. */
export const UI = [
  CardComponent, ChipComponent, StatusChipComponent, BtnComponent, BtnSoftComponent,
  BlockComponent, PageHeaderComponent, ModalComponent, InlineErrorComponent,
  LabelComponent, TextInputComponent, TextAreaComponent, SelectComponent, CheckItemComponent,
]
