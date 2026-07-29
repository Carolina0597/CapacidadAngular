import { Component, Input, computed, signal } from '@angular/core'
import { DomSanitizer, SafeHtml } from '@angular/platform-browser'
import * as lucide from 'lucide'

/** Alias para nombres que cambiaron entre versiones de lucide. */
const ALIAS: Record<string, string> = {
  BarChart3: 'ChartColumn',
  CircleCheckBig: 'CircleCheck',
  Image: 'Image',
}

function toPascal(name: string): string {
  if (!name) return ''
  if (!name.includes('-') && /^[A-Z]/.test(name)) return name
  return name
    .split('-')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join('')
}

/**
 * Renderiza un icono de Lucide como SVG inline. Reemplaza a lucide-react.
 * Uso: <app-icon name="calendar-days" [size]="16" [strokeWidth]="2" [style.color]="'#000'"/>
 */
@Component({
  selector: 'app-icon',
  standalone: true,
  template: `<span class="app-icon" [style.display]="'inline-flex'" [innerHTML]="svg()"></span>`,
  styles: [':host{display:inline-flex;line-height:0}'],
})
export class IconComponent {
  private _name = signal('')
  private _size = signal(18)
  private _stroke = signal(2)

  @Input() set name(v: string) { this._name.set(v || '') }
  @Input() set size(v: number | string) { this._size.set(Number(v) || 18) }
  @Input() set strokeWidth(v: number | string) { this._stroke.set(Number(v) || 2) }

  constructor(private sanitizer: DomSanitizer) {}

  svg = computed<SafeHtml>(() => {
    const pascal = toPascal(this._name())
    const key = (lucide as any)[pascal] ? pascal : (lucide as any)[ALIAS[pascal]] ? ALIAS[pascal] : pascal
    const node = (lucide as any)[key] as [string, Record<string, any>][] | undefined
    const size = this._size()
    const sw = this._stroke()
    const children = Array.isArray(node)
      ? node
          .map(([tag, attrs]) => {
            const a = Object.entries(attrs || {})
              .map(([k, val]) => `${k}="${val}"`)
              .join(' ')
            return `<${tag} ${a} />`
          })
          .join('')
      : ''
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`
    return this.sanitizer.bypassSecurityTrustHtml(svg)
  })
}
