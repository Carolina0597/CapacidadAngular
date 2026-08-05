import { Component, Input, computed, signal } from '@angular/core'
import { NgIcon } from '@ng-icons/core'
import { GCO_ICON_ALIASES } from './icons'

/**
 * Icono del sistema, ahora respaldado por **ng-icons** (`@ng-icons/core`) con el
 * packset **Feather** (`@ng-icons/feather-icons`) como fuente primaria. Los iconos
 * que Feather no provee se registran como SVG personalizados con la geometria
 * original (ver `icons.ts`), de modo que NO se pierde ningun icono ni el diseno.
 *
 * La API publica es identica a la anterior, por lo que ningun call-site cambia:
 *   <app-icon name="calendar-days" [size]="16" [strokeWidth]="2" [style.color]="'#000'"/>
 *
 * Los nombres se siguen pasando en kebab-case; internamente se traducen a la clave
 * registrada en ng-icons mediante `GCO_ICON_ALIASES`. El color se hereda por
 * `currentColor` desde el host (igual que antes).
 */
@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [NgIcon],
  template: `<ng-icon [name]="key()" [size]="sizePx()" [strokeWidth]="stroke()"></ng-icon>`,
  styles: [':host{display:inline-flex;line-height:0}ng-icon{display:inline-flex;line-height:0}'],
})
export class IconComponent {
  private _name = signal('')
  private _size = signal(18)
  private _stroke = signal(2)

  @Input() set name(v: string) { this._name.set(v || '') }
  @Input() set size(v: number | string) { this._size.set(Number(v) || 18) }
  @Input() set strokeWidth(v: number | string) { this._stroke.set(Number(v) || 2) }

  /** kebab-case (o clave ya registrada) -> clave registrada en ng-icons. */
  key = computed<string>(() => {
    const n = this._name()
    return GCO_ICON_ALIASES[n] ?? n
  })

  /** ng-icons espera la medida como string con unidad. */
  sizePx = computed<string>(() => `${this._size()}px`)
  stroke = computed<number>(() => this._stroke())
}
