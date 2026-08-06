/* ============================================================================
 * GCO · STORE (Angular port) — estado global compartido con persistencia local,
 * auditoría y notificaciones simuladas. Fuente única en runtime.
 *
 * Patrón original: store a nivel de módulo + useSyncExternalStore (React).
 * Port: servicio Angular con signal reactivo. La lógica de acciones y
 * selectores se conserva 1:1.
 * ========================================================================== */
import { Injectable, signal } from '@angular/core'
import {
  AGENDA_BY_PERIOD,
  ANS_DIAS_REVISION,
  CAPACITY_SNAPSHOT,
  PERIODOS,
  ES,
  Role,
  CAPACIDAD_MENSUAL_HORAS,
  SCHEMA,
  TEAM,
  TODAY,
  USERS,
  daysBetween,
  seed,
  teamRisk,
  uid,
  nowISO,
  type AccessRequest,
  type AccessStatus,
  type AuditEntry,
  type Enrollment,
  type ApprovalRequest,
  type Citation,
  type Attendance,
  type EventReview,
  type EventClosureResult,
  type EventStatus,
  type GcoEvent,
  type GcoState,
  type Grant,
  type Notification,
  type Period,
  type Publication,
  type User,
} from './domain'

const KEY = 'gco.state.v2'

/* ---- Persistencia ---- */
const hasLS = () => { try { return typeof window !== 'undefined' && !!window.localStorage } catch { return false } }
function load(): GcoState | null {
  if (hasLS()) {
    try { const raw = window.localStorage.getItem(KEY); if (raw) { const parsed = JSON.parse(raw) as GcoState; if (parsed && parsed.version === SCHEMA) return parsed } } catch { /* ignore */ }
  }
  return null
}
function persist(s: GcoState) { if (hasLS()) { try { window.localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } } }

const prettyDate = (value?: string) => value ? new Date(value).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : 'fecha por confirmar'
const sortNotifications = (items: Notification[]) => [...items].sort((a, b) => {
  if (a.esPlantilla && b.esPlantilla) { const byStep = (a.processOrder ?? 9999) - (b.processOrder ?? 9999); if (byStep !== 0) return byStep }
  if (a.esPlantilla !== b.esPlantilla) return a.esPlantilla ? 1 : -1
  return b.fecha.localeCompare(a.fecha)
})

/* ---- Helpers de auditoría y notificaciones ---- */
function audit(s: GcoState, e: Omit<AuditEntry, 'id' | 'ts'>): AuditEntry[] { return [{ id: uid('AUD'), ts: nowISO(), ...e }, ...s.audit] }
function notif(s: GcoState, n: Omit<Notification, 'id' | 'fecha' | 'leida' | 'fallida'> & Partial<Pick<Notification, 'fallida'>>): Notification[] {
  return [{ id: uid('N'), fecha: nowISO(), leida: false, fallida: false, remitente: 'Gestión de Capacidad Organizacional', asunto: n.titulo, activador: 'Se genera automáticamente por una acción del flujo', ...n }, ...s.notifications]
}

@Injectable({ providedIn: 'root' })
export class GcoStore {
  private seededState: GcoState = seed()
  private _state = signal<GcoState>(this.seededState)
  private hydrated = false

  /** Signal de solo lectura del estado global. */
  readonly state = this._state.asReadonly()
  /** Acceso directo al valor actual del estado. */
  getState = (): GcoState => this._state()

  private commit(next: GcoState) { this._state.set(next); persist(next) }
  private get s() { return this._state() }

  /** Rehidrata desde localStorage una sola vez, tras el montaje en cliente. */
  hydrateFromStorage() {
    if (this.hydrated) return
    this.hydrated = true
    const persisted = load()
    if (persisted) this._state.set({ ...this.seededState, ...persisted, promoterAreaCapacities: persisted.promoterAreaCapacities || this.seededState.promoterAreaCapacities, capacityPolicies: persisted.capacityPolicies || this.seededState.capacityPolicies })
  }

  /* ============================================================================
   * ACCIONES
   * ========================================================================== */
  boot() { this.commit({ ...this.s, session: { ...this.s.session, booted: true } }) }
  login(userId: string) {
    const u = USERS[userId]; if (!u) return
    this.commit({ ...this.s, session: { ...this.s.session, userId, role: u.roles[0], booted: true }, audit: audit(this.s, { actor: userId, action: 'auth.login', entity: 'system', entityId: userId }) })
  }
  setRole(role: Role) { this.commit({ ...this.s, session: { ...this.s.session, role }, audit: audit(this.s, { actor: this.s.session.userId, action: `auth.role:${role}`, entity: 'system', entityId: role }) }) }
  setPeriodo(periodo: Period) { this.commit({ ...this.s, session: { ...this.s.session, periodo }, audit: audit(this.s, { actor: this.s.session.userId, action: `session.periodo:${periodo}`, entity: 'system', entityId: periodo }) }) }
  setMenu(menuCollapsed: boolean) { this.commit({ ...this.s, session: { ...this.s.session, menuCollapsed } }) }
  markRead(id: string) { this.commit({ ...this.s, notifications: this.s.notifications.map((n) => (n.id === id ? { ...n, leida: true } : n)) }) }
  markAllRead(role: Role, correo?: string) { this.commit({ ...this.s, notifications: this.s.notifications.map((n) => (n.destinatarioRol === role || (!!correo && n.destinatarioCorreo === correo) ? { ...n, leida: true } : n)) }) }

  createAccessRequest(payload: Partial<AccessRequest>, actor: string, isDraft: boolean): AccessRequest {
    const estado: AccessStatus = isDraft ? 'borrador' : 'enviada'
    const tz: any = isDraft
      ? [{ actor, ts: nowISO(), from: null, to: 'borrador', comentario: 'Borrador guardado' }]
      : [{ actor, ts: nowISO(), from: null, to: 'borrador', comentario: 'Creación' }, { actor, ts: nowISO(), from: 'borrador', to: 'enviada', comentario: 'Envío a For+' }]
    const req = { ...(payload as AccessRequest), id: payload.id || uid('SOL'), createdAt: nowISO(), estado, traza: tz }
    this.commit({
      ...this.s,
      accessRequests: [req, ...this.s.accessRequests.filter((r) => r.id !== req.id)],
      audit: audit(this.s, { actor, action: isDraft ? 'access.draft' : 'access.send', entity: 'access_request', entityId: req.id, after: estado, comment: req.comunidad }),
      notifications: estado === 'enviada'
        ? notif(this.s, { kind: 'evento_recibido', destinatarioRol: Role.ForPlus, titulo: '📥 Nueva solicitud de acceso', descripcion: `${req.solicitante} solicita acceso (${req.comunidad}).`, requiereAccion: true, rel: req.id, asunto: `📥 Nueva solicitud de acceso · ${req.comunidad}`, preheader: 'Revisa la comunidad, los permisos solicitados y la vigencia propuesta.', cuerpo: `Hola equipo For+ 👋\n\n${req.solicitante} envió una nueva solicitud de acceso para la comunidad ${req.comunidad}.\n\n📅 Vigencia solicitada: ${(req as any).vigenciaHasta}\n🧾 Justificación: ${req.justificacion}\n\nCuando puedan, ingresen al aplicativo para revisar la solicitud y registrar la decisión.`, ctaLabel: 'Revisar solicitud', processOrder: 1 })
        : this.s.notifications,
    })
    return req
  }
  updateAccessDraft(id: string, patch: Partial<AccessRequest>, actor: string) {
    this.commit({ ...this.s, accessRequests: this.s.accessRequests.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowISO() } : r)), audit: audit(this.s, { actor, action: 'access.edit', entity: 'access_request', entityId: id }) })
  }
  resendAccessRequest(id: string, patch: Partial<AccessRequest>, actor: string) {
    const r = this.s.accessRequests.find((x) => x.id === id); if (!r) return
    const tz = [...r.traza, { actor, ts: nowISO(), from: r.estado, to: 'enviada', comentario: 'Reenvío tras ajuste' }]
    this.commit({
      ...this.s,
      accessRequests: this.s.accessRequests.map((x) => (x.id === id ? { ...x, ...patch, estado: 'enviada', updatedAt: nowISO(), traza: tz } : x)),
      audit: audit(this.s, { actor, action: 'access.resend', entity: 'access_request', entityId: id, after: 'enviada' }),
      notifications: notif(this.s, { kind: 'evento_recibido', destinatarioRol: Role.ForPlus, titulo: '🔁 Solicitud de acceso reenviada', descripcion: `${r.solicitante} reenvió su solicitud (${r.comunidad}).`, requiereAccion: true, rel: id, asunto: `🔁 Solicitud reenviada · ${r.comunidad}`, preheader: 'La persona ajustó la solicitud y quedó nuevamente pendiente de revisión.', cuerpo: `Hola equipo For+ 👋\n\n${r.solicitante} ajustó la solicitud ${id} y la reenvió para revisión.\n\nPueden ingresar al aplicativo para validar la versión actualizada y continuar con el proceso.`, ctaLabel: 'Revisar solicitud', processOrder: 1 }),
    })
  }
  transitionAccess(id: string, to: AccessStatus, actor: string, opts?: { comentario?: string; permisosFinales?: string[]; vigenciaFinal?: string }) {
    const r = this.s.accessRequests.find((x) => x.id === id); if (!r) return
    const tz = [...r.traza, { actor, ts: nowISO(), from: r.estado, to, comentario: opts?.comentario || `Estado: ${to}` }]
    let grants = this.s.grants
    if (to === 'aprobada') {
      const g: Grant = { reqId: id, comunidad: r.comunidad, permisos: opts?.permisosFinales || r.roles, vigencia: opts?.vigenciaFinal || r.vigencia, ts: nowISO() }
      grants = { ...this.s.grants, [r.solicitante]: [g, ...(this.s.grants[r.solicitante] || [])] }
    }
    const notifMap: Partial<Record<AccessStatus, { t: string; d: string; asunto: string; preheader: string; cuerpo: string; cta: string }>> = {
      revision: { t: '🔎 Solicitud en revisión', d: `Tu solicitud (${r.comunidad}) está siendo revisada por For+.`, asunto: '🔎 Tu solicitud está en revisión', preheader: 'Estamos validando la información de tu solicitud.', cuerpo: `Hola ${r.solicitante.split(' ')[0]} 👋\n\nTu solicitud de acceso para la comunidad ${r.comunidad} ya está en revisión 🔎\n\nCuando tengamos una decisión, te enviaremos una nueva notificación.`, cta: 'Ver solicitud' },
      devuelta: { t: '🛠️ Solicitud devuelta', d: opts?.comentario || `Tu solicitud (${r.comunidad}) fue devuelta para ajustes.`, asunto: '🛠️ Ajustes requeridos en tu solicitud de acceso', preheader: 'Revisa la observación y vuelve a enviar la solicitud.', cuerpo: `Hola ${r.solicitante.split(' ')[0]} 👋\n\nRevisamos tu solicitud de acceso para la comunidad ${r.comunidad} y por ahora quedó devuelta para ajustes 🛠️\n\nObservación: ${opts?.comentario || 'Por favor revisa la información registrada.'}\n\nCuando la ajustes, podrás reenviarla desde la aplicación.`, cta: 'Ajustar solicitud' },
      aprobada: { t: '✅ Acceso aprobado', d: `Se aprobó tu acceso para ${r.comunidad}. Ya puedes gestionar espacios.`, asunto: '✅ Tu solicitud de acceso fue aprobada', preheader: 'Ya puedes ingresar con el acceso habilitado.', cuerpo: `Hola ${r.solicitante.split(' ')[0]} 👋\n\n¡Buenas noticias! ✅\n\nTu solicitud de acceso para la comunidad ${r.comunidad} fue aprobada. Ya puedes ingresar al aplicativo con el acceso habilitado.\n\nSi notas alguna novedad, por favor avísanos.`, cta: 'Ver solicitud' },
      rechazada: { t: '❌ Solicitud rechazada', d: opts?.comentario || `Tu solicitud (${r.comunidad}) fue rechazada.`, asunto: '❌ Resultado de tu solicitud de acceso', preheader: 'Consulta el motivo registrado por For+.', cuerpo: `Hola ${r.solicitante.split(' ')[0]} 👋\n\nTe informamos que tu solicitud de acceso para la comunidad ${r.comunidad} fue rechazada ❌\n\nMotivo registrado: ${opts?.comentario || 'Sin observación.'}\n\nSi lo necesitas, puedes revisar el detalle en la aplicación.`, cta: 'Ver solicitud' },
    }
    const nm = notifMap[to]
    this.commit({
      ...this.s, grants,
      accessRequests: this.s.accessRequests.map((x) => (x.id === id ? { ...x, estado: to, observaciones: opts?.comentario ?? x.observaciones, permisosFinales: opts?.permisosFinales ?? x.permisosFinales, vigenciaFinal: opts?.vigenciaFinal ?? x.vigenciaFinal, updatedAt: nowISO(), traza: tz } : x)),
      audit: audit(this.s, { actor, action: `access.${to}`, entity: 'access_request', entityId: id, after: to, comment: opts?.comentario }),
      notifications: nm ? notif(this.s, { kind: to === 'aprobada' ? 'aprobacion' : 'informativa', destinatarioRol: Role.Colaborador, destinatarioCorreo: r.correo, activador: `For+ cambia la solicitud a estado ${to}.`, titulo: nm.t, descripcion: nm.d, requiereAccion: to === 'devuelta', rel: id, asunto: nm.asunto, preheader: nm.preheader, cuerpo: nm.cuerpo, ctaLabel: nm.cta, processOrder: 2, fallida: to === 'rechazada' } as any) : this.s.notifications,
    })
  }
  revokeGrant(userName: string, reqId: string, actor: string) { this.commit({ ...this.s, grants: { ...this.s.grants, [userName]: (this.s.grants[userName] || []).filter((g) => g.reqId !== reqId) }, audit: audit(this.s, { actor, action: 'access.revoke', entity: 'grant', entityId: reqId, comment: userName }) }) }
  changeGrantRole(userName: string, reqId: string, role: string, actor: string) { this.commit({ ...this.s, grants: { ...this.s.grants, [userName]: (this.s.grants[userName] || []).map((g) => (g.reqId === reqId ? { ...g, permisos: [role], ts: nowISO() } : g)) }, audit: audit(this.s, { actor, action: 'access.role_change', entity: 'grant', entityId: reqId, after: role, comment: userName }) }) }

  saveEvent(model: Record<string, any>, actor: string, isDraft: boolean): GcoEvent {
    const estado: EventStatus = isDraft ? 'borrador' : 'en_revision'
    const id = model['id'] as string
    const exists = this.s.events.some((e) => e.id === id)
    const prev = this.s.events.find((e) => e.id === id)
    const tz = [...(prev?.traza || []), { actor, ts: nowISO(), from: prev?.estado || null, to: estado, comentario: isDraft ? 'Borrador guardado' : 'Enviado a For+' }]
    const event: GcoEvent = { ...(prev || ({} as GcoEvent)), id, nombre: model['nombre'], area: model['areaPrincipal'], tipo: model['tipo'], estado, cruce: !!model['_cruce'], periodo: model['periodo'], responsable: model['responsable'], createdBy: actor, createdAt: prev?.createdAt || nowISO(), updatedAt: nowISO(), fecha: model['fecha'], sesiones: model['sesiones'] || [], model, traza: tz }
    let nextEnrollments = this.s.enrollments
    if (!isDraft && model['requiereInscripcion'] === false) {
      const allPeople = (model['personas'] || []).filter((p: any) => p.valido)
      const approvalEmails = new Set(((model['gruposAprobacionInvitados'] || []).flatMap((g: any) => g.personasCorreos || []).length ? (model['gruposAprobacionInvitados'] || []).flatMap((g: any) => g.personasCorreos || []) : (model['personasAprobacionCorreos'] || [])).map((x: string) => x.toLowerCase()))
      for (const person of allPeople) {
        const invited = Object.values(USERS).find((u) => u.correo.toLowerCase() === String(person.correo).toLowerCase())
        if (!invited) continue
        let enrollment = nextEnrollments.find((x) => x.eventId === id && x.userId === invited.id)
        if (!enrollment) {
          const needsApproval = !!model['requiereAprobacionInvitados'] && approvalEmails.has(invited.correo.toLowerCase())
          enrollment = { id: uid('INS'), eventId: id, userId: invited.id, sessionIds: [], createdAt: nowISO(), fechaInscripcion: nowISO(), estadoInscripcion: 'confirmado', confirmaDisponibilidad: true, aceptaPoliticaCancelacion: true, aceptaNoGarantiaCupo: true, capacidadAntes: 0, capacidadProyectada: 2, cruceDetectado: !!model['_cruce'], approvalState: 'no_requiere', estadoCupo: needsApproval ? 'sin_asignar' : 'aprobado', liderNotificado: false, estadoCitacion: 'pendiente', estadoAsistencia: 'pendiente' }
          nextEnrollments = [enrollment, ...nextEnrollments]
        }
      }
    }
    this.commit({
      ...this.s, enrollments: nextEnrollments,
      events: exists ? this.s.events.map((e) => (e.id === id ? event : e)) : [event, ...this.s.events],
      audit: audit(this.s, { actor, action: isDraft ? 'event.draft' : 'event.send', entity: 'event', entityId: id, after: estado, comment: model['nombre'] }),
      notifications: estado === 'en_revision'
        ? notif({ ...this.s, notifications: notif(this.s, { kind: 'informativa', destinatarioRol: Role.AreaPromotora, destinatarioCorreo: USERS[actor]?.correo, titulo: 'Evento enviado a revisión', descripcion: `“${model['nombre']}” fue enviado correctamente a For+.`, requiereAccion: false, rel: id }) }, { kind: 'evento_recibido', destinatarioRol: Role.ForPlus, titulo: 'Nuevo evento para revisar', descripcion: `“${model['nombre']}” fue enviado por el área promotora.`, requiereAccion: true, rel: id })
        : this.s.notifications,
    })
    return event
  }
  updateEventPiece(id: string, actor: string, piezaEvento: any | null) {
    const ev = this.s.events.find((e) => e.id === id); if (!ev) return
    const model = { ...(ev.model || {}), piezaEvento, requierePieza: !!piezaEvento, piezaEstado: piezaEvento ? 'Lista' : 'Pendiente' }
    this.commit({
      ...this.s,
      events: this.s.events.map((e) => e.id === id ? { ...e, model, updatedAt: nowISO(), traza: [...e.traza, { actor, ts: nowISO(), from: e.estado, to: e.estado, comentario: piezaEvento ? 'Pieza gráfica cargada desde Mis eventos' : 'Pieza gráfica eliminada desde Mis eventos' }] } : e),
      audit: audit(this.s, { actor, action: piezaEvento ? 'event.piece_upload' : 'event.piece_remove', entity: 'event', entityId: id, after: piezaEvento?.nombre || 'sin pieza' }),
    })
  }

  decideEvent(id: string, to: EventStatus, actor: string, opts?: { comentario?: string; review?: Partial<EventReview>; prioridad?: GcoEvent['prioridad'] }) {
    const ev = this.s.events.find((e) => e.id === id); if (!ev) return
    const review: EventReview | undefined = opts?.review ? { ...(ev.review || {}), ...opts.review, revisor: USERS[actor]?.nombre || actor, decidedAt: nowISO(), decision: to } : ev.review
    const tz = [...ev.traza, { actor: USERS[actor]?.nombre || actor, ts: nowISO(), from: ev.estado, to, comentario: opts?.comentario || `Decisión: ${to}` }]
    const LABEL: Partial<Record<EventStatus, { t: string; d: string }>> = {
      en_revision: { t: 'Evento en revisión', d: `“${ev.nombre}” entró en revisión por For+.` },
      devuelto: { t: 'Evento devuelto', d: opts?.comentario || `“${ev.nombre}” fue devuelto para ajustes.` },
      aprobado: { t: 'Evento aprobado', d: `“${ev.nombre}” fue aprobado y tiene periodo asignado.` },
      aprobado_condicionado: { t: 'Evento aprobado con condiciones', d: `“${ev.nombre}” fue aprobado con condiciones.` },
      pendiente_priorizacion: { t: 'Evento priorizado', d: `“${ev.nombre}” fue priorizado para otro periodo.` },
      rechazado: { t: 'Evento rechazado', d: opts?.comentario || `“${ev.nombre}” fue rechazado.` },
    }
    const nm = LABEL[to]
    const periodo = opts?.review?.periodoEjecucion || opts?.review?.periodoDestino
    const plannedHours = (ev.sesiones || []).reduce((sum, ses:any) => { const start=String(ses.ini||ses.horaInicio||'08:00').split(':').map(Number); const end=String(ses.fin||ses.horaFin||'10:00').split(':').map(Number); return sum + Math.max(0, ((end[0]*60+end[1])-(start[0]*60+start[1]))/60) }, 0) || Number((ev.model as any)?.duracion || 2)
    const rescheduleRecord = ['priorizado_otro_periodo','reprogramado'].includes(to) ? { fromPeriod: ev.periodo, toPeriod: periodo || ev.periodo, originalDate: ev.fecha, newDate: opts?.review?.fechaConfirmada, plannedHours, reason: opts?.comentario || 'Aplazamiento', recordedAt: nowISO(), recordedBy: actor } : null
    let nextApprovals = this.s.approvals
    let nextEnrollments = this.s.enrollments
    let nextNotifications = this.s.notifications
    if (['aprobado', 'aprobado_condicionado'].includes(to)) {
      const model: any = ev.model || {}
      if (model.requiereInscripcion === false && model.requiereAprobacionInvitados) {
        const configuredGroups = (model.gruposAprobacionInvitados || []).length ? model.gruposAprobacionInvitados : [{ id: 'legacy', nombre: 'Invitados definidos', correosAprobadores: model.correoAprobadorInvitados ? [model.correoAprobadorInvitados] : [], correoAprobador: model.correoAprobadorInvitados, instrucciones: model.instruccionesAprobacionInvitados, personasCorreos: model.personasAprobacionCorreos || [] }]
        for (const group of configuredGroups) {
          const groupApprovers = group.correosAprobadores || (group.correoAprobador ? [group.correoAprobador] : [])
          if (!groupApprovers.length || !(group.personasCorreos || []).length) continue
          const selected = new Set((group.personasCorreos || []).map((x: string) => x.toLowerCase()))
          const targetEnrollments = nextEnrollments.filter((en) => { if (en.eventId !== id) return false; const u = USERS[en.userId]; return !!u && selected.has(u.correo.toLowerCase()) })
          const already = nextApprovals.some((a) => a.eventId === id && a.estado === 'pendiente' && groupApprovers.every((correo:string) => a.correosAprobadores?.includes(correo)))
          if (!targetEnrollments.length || already) continue
          const approval: ApprovalRequest = { id: uid('APR'), eventId: id, enrollmentIds: targetEnrollments.map((x) => x.id), userIds: targetEnrollments.map((x) => x.userId), approverType: groupApprovers.length > 1 ? 'varios' : 'aprobador_especifico', approvers: groupApprovers, correosAprobadores: groupApprovers, regla: 'todos', fechaLimite: model.fecha || '', instrucciones: group.instrucciones || 'Autorizar asistencia', observacionObligatoriaAprobar: false, recordatorios: true, numeroRecordatorios: 0, escalado: false, comportamientoAlVencer: 'escalar', estado: 'pendiente', respuestas: [], createdBy: actor, createdAt: nowISO() }
          nextApprovals = [approval, ...nextApprovals]
          nextEnrollments = nextEnrollments.map((en) => (targetEnrollments.some((t) => t.id === en.id) ? { ...en, approvalState: 'pendiente' as const, liderNotificado: true, fechaNotificacionLider: nowISO() } : en))
          for (const correo of groupApprovers) nextNotifications = notif({ ...this.s, notifications: nextNotifications }, { kind: 'aprobacion', destinatarioRol: Role.Lider, destinatarioCorreo: correo, titulo: 'Aprobación formal requerida', descripcion: `Tienes ${targetEnrollments.length} persona(s) del grupo “${group.nombre || 'Invitados'}” por aprobar para “${ev.nombre}”.`, requiereAccion: true, rel: approval.id })
        }
      }
    }
    this.commit({
      ...this.s, approvals: nextApprovals, enrollments: nextEnrollments,
      events: this.s.events.map((e) => (e.id === id ? { ...e, estado: to, review, prioridad: opts?.prioridad ?? e.prioridad, periodo: periodo || e.periodo, reprogramaciones: rescheduleRecord ? [...(e.reprogramaciones || []), rescheduleRecord] : e.reprogramaciones, updatedAt: nowISO(), traza: tz } : e)),
      audit: audit(this.s, { actor, action: `event.${to}`, entity: 'event', entityId: id, after: to, comment: opts?.comentario || ev.nombre }),
      notifications: nm ? notif(this.s, { kind: to === 'aprobado' || to === 'aprobado_condicionado' ? 'aprobacion' : 'informativa', destinatarioRol: Role.AreaPromotora, titulo: nm.t, descripcion: nm.d, requiereAccion: to === 'devuelto', rel: id }) : nextNotifications,
    })
  }
  resubmitEvent(id: string, actor: string) {
    const ev = this.s.events.find((e) => e.id === id); if (!ev) return
    const tz = [...ev.traza, { actor: USERS[actor]?.nombre || actor, ts: nowISO(), from: ev.estado, to: 'en_revision', comentario: 'Reenvío tras ajuste' }]
    this.commit({ ...this.s, events: this.s.events.map((e) => (e.id === id ? { ...e, estado: 'en_revision', updatedAt: nowISO(), traza: tz } : e)), audit: audit(this.s, { actor, action: 'event.resubmit', entity: 'event', entityId: id, after: 'en_revision' }), notifications: notif(this.s, { kind: 'evento_recibido', destinatarioRol: Role.ForPlus, titulo: 'Evento reenviado para revisión', descripcion: `“${ev.nombre}” fue reenviado por el área promotora.`, requiereAccion: true, rel: id }) })
  }
  setEventOperationalStatus(id: string, to: EventStatus, actor: string, comment?: string) {
    const ev = this.s.events.find((e) => e.id === id); if (!ev) return
    const tz = [...ev.traza, { actor: USERS[actor]?.nombre || actor, ts: nowISO(), from: ev.estado, to, comentario: comment || `Estado operativo: ${to}` }]
    let publications = this.s.publications
    if (to === 'publicado') {
      const model: any = ev.model || {}
      const pub: Publication = { id: uid('PUB'), eventId: id, canal: model.canalPublicacion || 'Agenda', piezaId: model.piezaEvento?.id, estado: 'publicada', fechaPrevista: model.fechaPrevistaPublicacion, fechaReal: nowISO(), responsableId: actor }
      publications = [pub, ...publications.filter((x) => x.eventId !== id)]
    }
    this.commit({ ...this.s, publications, events: this.s.events.map((e) => (e.id === id ? { ...e, estado: to, updatedAt: nowISO(), traza: tz } : e)), audit: audit(this.s, { actor, action: `event.${to}`, entity: 'event', entityId: id, after: to, comment }), notifications: notif(this.s, { kind: 'informativa', destinatarioRol: to === 'inscripciones_abiertas' ? Role.Colaborador : Role.AreaPromotora, titulo: ES[to][0], descripcion: `“${ev.nombre}” cambió a ${ES[to][0].toLowerCase()}.`, requiereAccion: false, rel: id }) })
  }
  enroll(eventId: string, userId: string, sessionIds: string[], payload?: Partial<Enrollment>) {
    const ev = this.s.events.find((e) => e.id === eventId); const user = USERS[userId]
    if (!ev || !user || this.s.enrollments.some((x) => x.eventId === eventId && x.userId === userId && x.estadoInscripcion !== 'cancelado')) return
    const dur = (ev.sesiones || []).filter((x: any) => !sessionIds.length || sessionIds.includes((x as any).id)).reduce((a: number, x: any) => a + Number(x.duracionContabilizable ?? 2), 0) || 2
    const before = TEAM.find((m) => m.nombre === user.nombre)?.horasMes || 0
    const enrollment: Enrollment = { id: uid('INS'), eventId, userId, sessionIds, createdAt: nowISO(), fechaInscripcion: nowISO(), estadoInscripcion: 'inscrito', motivoInteres: payload?.motivoInteres || '', comentariosNecesidades: payload?.comentariosNecesidades || '', confirmaDisponibilidad: payload?.confirmaDisponibilidad ?? true, aceptaPoliticaCancelacion: payload?.aceptaPoliticaCancelacion ?? true, aceptaNoGarantiaCupo: payload?.aceptaNoGarantiaCupo ?? true, capacidadAntes: before, capacidadProyectada: before + dur, cruceDetectado: !!ev.cruce, approvalState: 'no_requiere', estadoCupo: 'sin_asignar', liderNotificado: true, fechaNotificacionLider: nowISO(), estadoCitacion: 'pendiente', estadoAsistencia: 'pendiente' }
    this.commit({ ...this.s, enrollments: [enrollment, ...this.s.enrollments], events: this.s.events.map((e) => (e.id === eventId ? { ...e, inscritos: (e.inscritos || 0) + 1 } : e)), audit: audit(this.s, { actor: userId, action: 'enrollment.create', entity: 'enrollment', entityId: enrollment.id, after: enrollment.estadoInscripcion }), notifications: notif({ ...this.s, notifications: notif(this.s, { kind: 'informativa', destinatarioRol: Role.Colaborador, destinatarioCorreo: user.correo, titulo: 'Inscripción registrada', descripcion: `Tu inscripción a “${ev.nombre}” fue registrada. La inscripción no garantiza cupo.`, requiereAccion: false, rel: eventId }) } as any, { kind: 'informativa', destinatarioRol: Role.Lider, titulo: 'Inscripción informativa de tu equipo', descripcion: `${user.nombre} se inscribió a “${ev.nombre}”. No requiere decisión mientras el área no solicite aprobación formal.`, requiereAccion: false, rel: eventId }) })
    return enrollment
  }
  cancelEnrollment(id: string, actor: string, motivo: string) {
    const en = this.s.enrollments.find((x) => x.id === id); if (!en) return
    this.commit({ ...this.s, enrollments: this.s.enrollments.map((x) => (x.id === id ? { ...x, estadoInscripcion: 'cancelado', estadoCupo: x.estadoCupo === 'aprobado' ? 'liberado' : x.estadoCupo, fechaCancelacion: nowISO(), motivoCancelacion: motivo } : x)), audit: audit(this.s, { actor, action: 'enrollment.cancel', entity: 'enrollment', entityId: id, after: 'cancelado', comment: motivo }) })
  }
  requestApproval(eventId: string, enrollmentIds: string[], actor: string, opts: Partial<ApprovalRequest>) {
    if (!enrollmentIds.length) return
    const ens = this.s.enrollments.filter((x) => enrollmentIds.includes(x.id))
    const req: ApprovalRequest = { id: uid('APR'), eventId, enrollmentIds, userIds: ens.map((x) => x.userId), approverType: opts.approverType || 'lider_directo', approvers: opts.approvers || ens.map((x) => USERS[x.userId]?.lider).filter(Boolean), correosAprobadores: opts.correosAprobadores || [], regla: opts.regla || 'todos', fechaLimite: opts.fechaLimite || '', instrucciones: opts.instrucciones || '', observacionObligatoriaAprobar: opts.observacionObligatoriaAprobar || false, recordatorios: opts.recordatorios ?? true, frecuenciaRecordatorio: opts.frecuenciaRecordatorio || 'Diario', maxRecordatorios: opts.maxRecordatorios || 3, numeroRecordatorios: 0, escalado: false, aprobadorAlterno: opts.aprobadorAlterno, comportamientoAlVencer: opts.comportamientoAlVencer || 'escalar', estado: 'pendiente', respuestas: [], createdBy: actor, createdAt: nowISO() }
    this.commit({ ...this.s, approvals: [req, ...this.s.approvals], enrollments: this.s.enrollments.map((x) => (enrollmentIds.includes(x.id) ? { ...x, approvalState: 'pendiente' } : x)), audit: audit(this.s, { actor, action: 'approval.request', entity: 'approval', entityId: req.id, after: 'pendiente' }), notifications: req.correosAprobadores.reduce((acc, correo) => notif({ ...this.s, notifications: acc }, { kind: 'aprobacion', destinatarioRol: Role.Lider, destinatarioCorreo: correo, activador: 'El área promotora selecciona personas inscritas y solicita aprobación formal.', titulo: 'Aprobación formal requerida', descripcion: `Tienes ${enrollmentIds.length} persona(s) por aprobar para este evento.`, requiereAccion: true, rel: req.id }), this.s.notifications) })
    return req
  }
  respondApproval(id: string, approver: string, decision: 'aprobada' | 'rechazada' | 'reprogramada', observacion?: string, nuevaFecha?: string, nuevaHora?: string) {
    const req = this.s.approvals.find((x) => x.id === id); if (!req) return
    const respuestas = [...req.respuestas.filter((r) => r.approver !== approver), { approver, decision, ts: nowISO(), observacion, nuevaFecha, nuevaHora }]
    const approved = req.regla === 'cualquiera' ? respuestas.some((r) => r.decision === 'aprobada') : req.approvers.every((a) => respuestas.some((r) => r.approver === a && r.decision === 'aprobada'))
    const rejected = respuestas.some((r) => r.decision === 'rechazada')
    const estado = decision === 'reprogramada' ? 'pendiente' : rejected ? 'rechazada' : approved ? 'aprobada' : 'pendiente'
    this.commit({ ...this.s, approvals: this.s.approvals.map((x) => (x.id === id ? { ...x, respuestas, estado, fechaRespuesta: estado !== 'pendiente' ? nowISO() : undefined } : x)), enrollments: this.s.enrollments.map((x) => (req.enrollmentIds.includes(x.id) && estado !== 'pendiente' ? { ...x, approvalState: estado === 'aprobada' ? 'aprobada' : 'rechazada' } : x)), audit: audit(this.s, { actor: approver, action: `approval.${decision}`, entity: 'approval', entityId: id, after: estado, comment: observacion }), notifications: notif(this.s, { kind: 'aprobacion', destinatarioRol: Role.AreaPromotora, titulo: `Aprobación ${estado}`, descripcion: `La solicitud ${id} quedó ${estado}.`, requiereAccion: false, rel: req.eventId }) })
  }
  setSeat(enrollmentId: string, estadoCupo: Enrollment['estadoCupo'], actor: string, motivo?: string) {
    const en = this.s.enrollments.find((x) => x.id === enrollmentId); if (!en) return
    const ev = this.s.events.find((x) => x.id === en.eventId); if (!ev) return
    const next = this.s.enrollments.map((x) => (x.id === enrollmentId ? { ...x, estadoCupo, estadoInscripcion: estadoCupo === 'rechazado' ? ('rechazado' as const) : ('confirmado' as const), motivoRechazo: estadoCupo === 'rechazado' ? motivo : x.motivoRechazo } : x))
    const approvedCount = next.filter((x) => x.eventId === en.eventId && x.estadoCupo === 'aprobado').length
    this.commit({ ...this.s, enrollments: next, events: this.s.events.map((x) => (x.id === en.eventId ? { ...x, aprobados: approvedCount } : x)), audit: audit(this.s, { actor, action: `seat.${estadoCupo}`, entity: 'enrollment', entityId: enrollmentId, after: estadoCupo, comment: motivo }), notifications: notif(this.s, { kind: 'informativa', destinatarioRol: Role.Colaborador, titulo: estadoCupo === 'aprobado' ? 'Cupo aprobado' : 'Cupo no asignado', descripcion: `Actualización de cupo para “${ev.nombre}”.`, requiereAccion: false, rel: ev.id }) })
  }
  recordAttendance(eventId: string, userId: string, estado: Attendance['estado'], actor: string, minutos = 0, sessionId?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return
    const key = sessionId || ev.sesiones[0]?.id || ev.sesiones[0]?.nombre || 'principal'
    const att: Attendance = { id: uid('ASI'), eventId, sessionId: key, userId, estado, minutosAsistidos: minutos, fuente: 'manual', fechaRegistro: nowISO(), registradoPor: actor }
    this.commit({ ...this.s, attendance: [att, ...this.s.attendance.filter((x) => !(x.eventId === eventId && x.userId === userId && x.sessionId === key))], enrollments: this.s.enrollments.map((x) => (x.eventId === eventId && x.userId === userId ? { ...x, estadoAsistencia: estado } : x)), events: this.s.events.map((x) => (x.id === eventId ? { ...x, estado: 'pendiente_cierre' } : x)), audit: audit(this.s, { actor, action: 'attendance.record', entity: 'event', entityId: eventId, after: estado }) })
  }

  registerEventClosure(eventId: string, actor: string, resultado: EventClosureResult, comment?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return false
    const asistentesCargados = this.s.attendance.some((x) => x.eventId === eventId)
    if (!asistentesCargados && !['rechazado_comite', 'aplazado_comite'].includes(resultado)) return false
    const nextStatus: EventStatus = resultado === 'rechazado_comite' ? 'rechazado' : resultado === 'aplazado_comite' ? 'reprogramado' : 'cerrado'
    const label = resultado === 'satisfactorio' ? 'Cierre satisfactorio' : resultado === 'no_satisfactorio' ? 'Cierre no satisfactorio' : resultado === 'rechazado_comite' ? 'Rechazado por el comité' : 'Aplazado por el comité'
    this.commit({ ...this.s, events: this.s.events.map((x) => (x.id === eventId ? { ...x, estado: nextStatus, cierre: { resultado, comentario: comment, asistentesCargados, registradoPor: actor, registradoAt: nowISO() }, updatedAt: nowISO(), traza: [...x.traza, { actor, ts: nowISO(), from: x.estado, to: nextStatus, comentario: `${label}${comment ? `: ${comment}` : ''}` }] } : x)), audit: audit(this.s, { actor, action: 'event.closure', entity: 'event', entityId: eventId, after: resultado, comment }), notifications: notif(this.s, { kind: 'informativa', destinatarioRol: Role.ForPlus, titulo: label, descripcion: `Se registró el cierre de “${ev.nombre}”.`, requiereAccion: false, rel: eventId }) })
    return true
  }
  closeEvent(eventId: string, actor: string, comment?: string) { return this.registerEventClosure(eventId, actor, 'satisfactorio', comment) }
  cancelEvent(id: string, actor: string, observacion: string) {
    const ev = this.s.events.find((e) => e.id === id); if (!ev || !observacion.trim()) return
    const traza = [...ev.traza, { actor: USERS[actor]?.nombre || actor, ts: nowISO(), from: ev.estado, to: 'cancelado', comentario: observacion }]
    this.commit({ ...this.s, events: this.s.events.map((e) => (e.id === id ? { ...e, estado: 'cancelado', updatedAt: nowISO(), traza } : e)), audit: audit(this.s, { actor, action: 'event.cancel', entity: 'event', entityId: id, after: 'cancelado', comment: observacion }), notifications: notif(this.s, { kind: 'informativa', destinatarioRol: Role.Colaborador, titulo: 'Evento cancelado', descripcion: `“${ev.nombre}” fue cancelado. Motivo: ${observacion}`, requiereAccion: false, rel: id }) })
  }
  updatePromoterAreaCapacity(area: string, ano: number, horas: number, actor: string) {
    if (!area.trim() || horas < 0) return
    const existing = this.s.promoterAreaCapacities.find((x) => x.area === area && x.ano === ano)
    const item = { id: existing?.id || uid('CAP-AREA'), area: area.trim(), ano, horasProyectadasAnuales: horas, createdByArea: existing?.createdByArea ?? true, updatedBy: actor, updatedAt: nowISO() }
    this.commit({ ...this.s, promoterAreaCapacities: existing ? this.s.promoterAreaCapacities.map((x) => x.id === existing.id ? item : x) : [item, ...this.s.promoterAreaCapacities], audit: audit(this.s, { actor, action: 'capacity.area.update', entity: 'promoter_area_capacity', entityId: item.id, after: `${horas} h`, comment: `${area} · ${ano}` }) })
  }
  updateCollaboratorAnnualCapacity(ano: number, horas: number, actor: string) {
    if (horas <= 0) return
    const item = { ano, horasAnualesPorColaborador: horas, updatedBy: actor, updatedAt: nowISO() }
    const exists = this.s.capacityPolicies.some((x) => x.ano === ano)
    this.commit({ ...this.s, capacityPolicies: exists ? this.s.capacityPolicies.map((x) => x.ano === ano ? item : x) : [item, ...this.s.capacityPolicies], capacityStandards: this.s.capacityStandards.map((x) => ({ ...x, horasAnuales: horas, horasMensuales: Math.round((horas / 12) * 10) / 10 })), audit: audit(this.s, { actor, action: 'capacity.collaborator.update', entity: 'capacity_policy', entityId: String(ano), after: `${horas} h/año` }) })
  }
  isAttendanceConfirmationOpen(eventId: string, sessionId?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return false
    const sessionKey = sessionId || ''
    const sessionConfig = ((ev.model as any)?.confirmacionSesiones || {}) as Record<string, boolean>
    const globalConfigured = ev.confirmacionAsistenciaHabilitada ?? !!(ev.model as any)?.confirmacionAsistenciaHabilitada
    const configured = sessionKey && Object.prototype.hasOwnProperty.call(sessionConfig, sessionKey) ? !!sessionConfig[sessionKey] : globalConfigured
    if (!configured) return false
    if ((ev.model as any)?.demoConfirmacionSiempreActiva === true) return true
    const sessions = sessionId ? (ev.sesiones || []).filter((x:any) => (x.id || x.nombre) === sessionId) : (ev.sesiones || [])
    const last = sessions.length ? [...sessions].sort((a:any,b:any) => `${a.fecha}${a.fin || a.horaFin || ''}`.localeCompare(`${b.fecha}${b.fin || b.horaFin || ''}`)).at(-1) as any : null
    const date = last?.fecha || ev.fecha
    const end = last?.fin || last?.horaFin || (ev.model as any)?.horaFin || '23:59'
    if (!date) return configured
    return new Date(`${date}T${end}:00`).getTime() > Date.now()
  }
  setAttendanceConfirmation(eventId: string, enabled: boolean, actor: string, sessionId?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return false
    const key = sessionId || ''
    const currentSessionConfig = ((ev.model as any)?.confirmacionSesiones || {}) as Record<string, boolean>
    const nextSessionConfig = key ? { ...currentSessionConfig, [key]: enabled } : currentSessionConfig
    this.commit({ ...this.s, events: this.s.events.map((x) => x.id === eventId ? { ...x, confirmacionAsistenciaHabilitada: key ? x.confirmacionAsistenciaHabilitada : enabled, model: { ...(x.model || {}), confirmacionAsistenciaHabilitada: key ? (x.model as any)?.confirmacionAsistenciaHabilitada : enabled, confirmacionSesiones: nextSessionConfig }, updatedAt: nowISO() } : x), audit: audit(this.s, { actor, action: enabled ? 'attendance.confirmation.enable' : 'attendance.confirmation.disable', entity: 'event', entityId: eventId, after: `${enabled ? 'habilitada' : 'deshabilitada'}${key ? ` · sesión ${key}` : ''}` }) })
    return true
  }
  confirmOwnAttendance(eventId: string, userId: string, actor: string, sessionId?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return false
    const key = sessionId || ev.sesiones[0]?.id || ev.sesiones[0]?.nombre || 'principal'
    if (!this.isAttendanceConfirmationOpen(eventId, key)) return false
    const existing = this.s.attendance.find((x) => x.eventId === eventId && x.userId === userId && x.sessionId === key)
    const att: Attendance = existing ? { ...existing, estado: 'asistio', confirmadaPorParticipante: true, fechaRegistro: nowISO(), registradoPor: actor } : { id: uid('ASI'), eventId, sessionId: key, userId, estado: 'asistio', minutosAsistidos: 0, fuente: 'manual', fechaRegistro: nowISO(), registradoPor: actor, confirmadaPorParticipante: true }
    this.commit({ ...this.s, attendance: [att, ...this.s.attendance.filter((x) => !(x.eventId === eventId && x.userId === userId && x.sessionId === key))], enrollments: this.s.enrollments.map((x) => x.eventId === eventId && x.userId === userId ? { ...x, estadoAsistencia: 'asistio' } : x), audit: audit(this.s, { actor, action: 'attendance.self_confirm', entity: 'event', entityId: eventId, after: 'confirmada' }) })
    return true
  }
  finalizeAttendanceConfirmation(eventId: string, actor: string, sessionId?: string) {
    const ev = this.s.events.find((x) => x.id === eventId); if (!ev) return false
    const key = sessionId || ev.sesiones[0]?.id || ev.sesiones[0]?.nombre || 'principal'
    const participants = this.s.enrollments.filter((x) => x.eventId === eventId && x.estadoInscripcion !== 'cancelado' && x.estadoCupo !== 'rechazado' && (!x.sessionIds?.length || x.sessionIds.includes(key)))
    let attendance = [...this.s.attendance]
    let enrollments = [...this.s.enrollments]
    for (const en of participants) {
      if (!attendance.some((a) => a.eventId === eventId && a.userId === en.userId && a.sessionId === key && a.estado === 'asistio')) {
        const att: Attendance = { id: uid('ASI'), eventId, sessionId: key, userId: en.userId, estado: 'no_asistio', minutosAsistidos: 0, fuente: 'manual', fechaRegistro: nowISO(), registradoPor: actor }
        attendance = [att, ...attendance.filter((a) => !(a.eventId === eventId && a.userId === en.userId && a.sessionId === key))]
        enrollments = enrollments.map((x) => x.id === en.id ? { ...x, estadoAsistencia: 'no_asistio' } : x)
      }
    }
    this.commit({ ...this.s, attendance, enrollments, events: this.s.events.map((x) => x.id === eventId ? { ...x, model: { ...(x.model || {}), confirmacionSesiones: { ...(((x.model as any)?.confirmacionSesiones || {}) as Record<string, boolean>), [key]: false } }, estado: 'pendiente_cierre', updatedAt: nowISO() } : x), audit: audit(this.s, { actor, action: 'attendance.confirmation.close', entity: 'event', entityId: eventId, after: 'deshabilitada', comment: 'Pendientes registrados como no asistentes.' }) })
    return true
  }

  addConfirmedAttendee(eventId: string, userId: string, actor: string) {
    this.recordAttendance(eventId, userId, 'pendiente', actor, 0)
  }

  reset() { this.commit(seed()) }
}

/* ============================================================================
 * SELECTORES (funciones puras sobre GcoState — idénticas al original)
 * ========================================================================== */
export const sel = {
  events: (s: GcoState) => s.events,
  user: (s: GcoState): User => USERS[s.session.userId],
  role: (s: GcoState): Role => s.session.role,
  eventsToReview: (s: GcoState) => s.events.filter((e) => ['en_revision'].includes(e.estado)),
  kpis: (s: GcoState) => ({
    registrados: s.events.length,
    porRevisar: s.events.filter((e) => ['en_revision'].includes(e.estado)).length,
    priorizacion: 0,
    aprobados: s.events.filter((e) => e.estado === 'aprobado').length,
    cruces: s.events.filter((e) => e.cruce).length,
    cierre: s.events.filter((e) => e.estado === 'pendiente_cierre').length,
    solicitudes: s.accessRequests.filter((r) => ['enviada', 'revision'].includes(r.estado)).length,
    notifFallidas: s.notifications.filter((n) => n.fallida).length,
    periodos: Object.values(s.periodosConfig).filter(Boolean).length,
    proximos: s.events.filter((e) => ['publicado', 'aprobado'].includes(e.estado)).length,
  }),
  governance: (s: GcoState) => {
    const evs = s.events
    const active = (e: GcoEvent) => ['en_revision'].includes(e.estado)
    const towardPublish = (e: GcoEvent) => ['aprobado', 'publicado'].includes(e.estado)
    const periodo = s.session.periodo
    const indicadores = { registrados: evs.length, porRevisar: evs.filter((e) => ['en_revision'].includes(e.estado)).length, priorizacion: 0, aprobados: evs.filter((e) => e.estado === 'aprobado').length, cruces: evs.filter((e) => e.cruce).length, cierre: evs.filter((e) => e.estado === 'pendiente_cierre').length }
    const cap = CAPACITY_SNAPSHOT
    const areaTop = cap.areas[0]
    const capacidad = { icod: cap.icod, colaboradores: cap.colaboradores, horasMes: cap.horasMes, comprometidas: cap.horasComprometidas, disponibles: cap.horasDisponibles, preventivas: cap.preventivas, criticas: cap.criticas, areaTop, areas: cap.areas }
    const periodosSinConfigurar = PERIODOS.filter((p) => !s.periodosConfig[p]).length
    const vencidosANS = evs.filter((e) => ['en_revision'].includes(e.estado) && daysBetween(TODAY, e.createdAt) > ANS_DIAS_REVISION).length
    const tareas = { solicitudes: s.accessRequests.filter((r) => ['enviada', 'revision'].includes(r.estado)).length, porRevisar: indicadores.porRevisar, vencidosANS, periodosSinConfigurar, notifFallidas: s.notifications.filter((n) => n.fallida).length, cierre: indicadores.cierre }
    const hitos = AGENDA_BY_PERIOD[periodo] ?? AGENDA_BY_PERIOD['Agosto 2026']
    const agenda = { proximos: evs.filter((e) => ['publicado', 'aprobado'].includes(e.estado)).length, inscripcionesAbiertas: hitos.inscripcionesAbiertas, fechaCorte: hitos.fechaCorte, sesionPriorizacion: hitos.sesionPriorizacion, fechaPublicacion: hitos.fechaPublicacion }
    const alertas = { cruces: evs.filter((e) => e.cruce).length, sinPieza: evs.filter((e) => towardPublish(e) && !(e.model && (e.model as any).piezaEvento)).length, sinResponsable: evs.filter((e) => active(e) && !e.responsable?.trim()).length, datosIncompletos: evs.filter((e) => active(e) && e.model === null).length, fueraDePlazo: evs.filter((e) => e.estado !== 'borrador' && daysBetween(e.createdAt, TODAY) > 0).length }
    return { periodo, indicadores, capacidad, tareas, agenda, alertas }
  },
  accessByUser: (name: string) => (s: GcoState) => s.accessRequests.filter((r) => r.solicitante === name),
  accessInbox: (s: GcoState) => s.accessRequests,
  grantsByUser: (name: string) => (s: GcoState) => s.grants[name] || [],
  eventById: (id: string) => (s: GcoState) => s.events.find((e) => e.id === id),
  team: (s: GcoState) => {
    const nombre = USERS[s.session.userId]?.nombre ?? ''
    const members = TEAM.filter((m) => m.lider === nombre)
    const total = members.length
    const inscripciones = members.reduce((a, m) => a + m.inscripciones, 0)
    const pendientes = members.reduce((a, m) => a + m.pendientes, 0)
    const criticos = members.filter((m) => teamRisk(m.horasMes)[0] === 'critico').length
    const moderados = members.filter((m) => teamRisk(m.horasMes)[0] === 'moderado').length
    const horasMes = members.reduce((a, m) => a + m.horasMes, 0)
    const asistencia = total ? Math.round(members.reduce((a, m) => a + m.asistencia, 0) / total) : 0
    const capacidadMes = total * CAPACIDAD_MENSUAL_HORAS
    const ocupacion = capacidadMes ? Math.round((horasMes / capacidadMes) * 100) : 0
    return { members, total, inscripciones, pendientes, criticos, moderados, horasMes, capacidadMes, ocupacion, asistencia }
  },
  /** Resumen por área promotora (para el panel de capacidad For+). */
  areaSummary: (s: GcoState) => {
    const map = new Map<string, { area: string; horasProgramadas: number; horasEjecutadas: number }>()
    for (const e of s.events) {
      const area = (e as any).areaPromotora || e.area || 'Sin área'
      const sesiones = e.sesiones || []
      const horas = sesiones.reduce((a: number, x: any) => a + Number(x.duracionContabilizable || x.duracionCalculada || 0), 0) || Number((e.model as any)?.duracion || 2) || 2
      const ejec = s.attendance.filter((a) => a.eventId === e.id && ['asistio', 'parcial', 'Asistió'].includes(a.estado)).length ? horas : 0
      const cur = map.get(area) || { area, horasProgramadas: 0, horasEjecutadas: 0 }
      cur.horasProgramadas += horas; cur.horasEjecutadas += ejec
      map.set(area, cur)
    }
    return Array.from(map.values())
  },
  notifsFor: (role: Role, correo?: string) => (s: GcoState) => sortNotifications(s.notifications.filter((n) => n.destinatarioRol === role || (!!correo && n.destinatarioCorreo === correo))),
  unread: (role: Role) => (s: GcoState) => { const correo = USERS[s.session.userId]?.correo; return s.notifications.filter((n) => (n.destinatarioRol === role || (!!correo && n.destinatarioCorreo === correo)) && !n.leida).length },
  unreadFor: (role: Role, correo: string) => (s: GcoState) => s.notifications.filter((n) => !n.esPlantilla && !n.leida && (n.destinatarioRol === role || (!!correo && n.destinatarioCorreo === correo))).length,
}
