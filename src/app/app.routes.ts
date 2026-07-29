import { Routes } from '@angular/router'
import { AppShellComponent } from './shell/app-shell.component'
import { HomeComponent } from './screens/home.component'
import { CapacityScreenComponent, AnalyticsScreenComponent, AdministrationScreenComponent, AuditScreenComponent, ApprovalsScreenComponent, CitationsScreenComponent, AttendanceClosureScreenComponent } from './screens/operations.component'
import { GestionEventosComponent } from './screens/gestion-eventos.component'
import { MisEventosComponent } from './screens/mis-eventos.component'
import { MiEquipoComponent } from './screens/mi-equipo.component'
import { CalendarioComponent } from './screens/calendario.component'
import { NotificacionesComponent } from './screens/notificaciones.component'
import { SolicitarAccesoComponent } from './screens/solicitar-acceso.component'
import { SolicitudesAccesoComponent } from './screens/solicitudes-acceso.component'
import { EventDetailComponent } from './screens/event-detail.component'
import { RedirectComponent } from './screens/redirect.component'
import { EventFormComponent } from './event-form/event-form.component'

export const routes: Routes = [
  {
    path: '', component: AppShellComponent, children: [
      { path: '', component: HomeComponent },
      { path: 'capacidad', component: CapacityScreenComponent },
      { path: 'analitica', component: AnalyticsScreenComponent },
      { path: 'administracion', component: AdministrationScreenComponent },
      { path: 'auditoria', component: AuditScreenComponent },
      { path: 'aprobaciones', component: ApprovalsScreenComponent },
      { path: 'citaciones', component: CitationsScreenComponent },
      { path: 'asistencia-y-cierre', component: AttendanceClosureScreenComponent },
      { path: 'gestion-de-eventos', component: GestionEventosComponent },
      { path: 'mis-eventos', component: MisEventosComponent },
      { path: 'mi-equipo', component: MiEquipoComponent },
      { path: 'calendario', component: CalendarioComponent },
      { path: 'agenda-de-eventos', component: CalendarioComponent },
      { path: 'notificaciones', component: NotificacionesComponent },
      { path: 'solicitar-acceso', component: SolicitarAccesoComponent },
      { path: 'solicitudes-de-acceso', component: SolicitudesAccesoComponent },
      { path: 'crear-evento', component: EventFormComponent },
      { path: 'editar-evento/:id', component: EventFormComponent },
      { path: 'evento/:id', component: EventDetailComponent },
      { path: 'personas', component: RedirectComponent, data: { from: '/personas' } },
      { path: 'areas', component: RedirectComponent, data: { from: '/areas' } },
      { path: 'periodos', component: RedirectComponent, data: { from: '/periodos' } },
      { path: 'eventos-por-revisar', component: RedirectComponent, data: { from: '/eventos-por-revisar' } },
      { path: 'inscritos-y-cupos', component: RedirectComponent, data: { from: '/inscritos-y-cupos' } },
      { path: 'eventos-disponibles', component: RedirectComponent, data: { from: '/eventos-disponibles' } },
      { path: 'mis-inscripciones', component: RedirectComponent, data: { from: '/mis-inscripciones' } },
      { path: '**', redirectTo: '' },
    ],
  },
]
