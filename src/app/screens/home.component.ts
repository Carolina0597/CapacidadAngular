import { Component, computed } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Role } from '../core/domain'
import { GcoStore, sel } from '../core/store'
import { GestionEventosComponent } from './gestion-eventos.component'
import { CalendarioComponent } from './calendario.component'
import { CapacityScreenComponent } from './operations.component'

/**
 * Home role-adaptive: replica el comportamiento del export `Home` original,
 * que delega en Gestión de eventos (For+), Calendario (Área promotora) o
 * la Radiografía de capacidad (colaborador / líder).
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, GestionEventosComponent, CalendarioComponent, CapacityScreenComponent],
  template: `
    <app-gestion-eventos *ngIf="role() === RoleEnum.ForPlus"></app-gestion-eventos>
    <app-calendario *ngIf="role() === RoleEnum.AreaPromotora"></app-calendario>
    <app-capacity-screen *ngIf="role() !== RoleEnum.ForPlus && role() !== RoleEnum.AreaPromotora"></app-capacity-screen>`,
})
export class HomeComponent {
  RoleEnum = Role
  constructor(private store: GcoStore) {}
  role = computed(() => sel.role(this.store.state()))
}
