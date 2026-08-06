/* ============================================================================
 * GCO · DOMINIO — tipos, constantes y datos simulados (reglas maestras)
 * Fuente única de verdad del modelo. No contiene UI ni estado mutable.
 * ========================================================================== */

/* ---- Roles y permisos ---- */
export const Role = {
  Colaborador: "colaborador",
  Lider: "lider",
  AreaPromotora: "area_promotora",
  ForPlus: "for_plus",
} as const
export type Role = (typeof Role)[keyof typeof Role]

export const ROLE_LABEL: Record<Role, string> = {
  colaborador: "Colaborador",
  lider: "Líder",
  area_promotora: "Área promotora",
  for_plus: "For+ / Comité",
}

/** Bits de permiso de navegación por rol (bitmask). */
export const ROLE_BIT: Record<Role, number> = {
  colaborador: 1,
  lider: 2,
  area_promotora: 4,
  for_plus: 8,
}

export type Permission = string

/* ---- Periodos ---- */
export type Period = string
export const PERIODOS: Period[] = ["Julio 2026", "Agosto 2026", "Septiembre 2026", "Octubre 2026"]

/* ---- Tono visual compartido ---- */
export type Tone =
  | "neutral"
  | "info"
  | "success"
  | "green"
  | "amber"
  | "orange"
  | "red"
  | "purple"
  | "blue"

/* ---- Estados de evento ---- */
export type EventStatus =
  | "borrador"
  | "enviado"
  | "en_revision"
  | "devuelto"
  | "ajustado"
  | "pendiente_priorizacion"
  | "aprobado"
  | "aprobado_condicionado"
  | "priorizado_otro_periodo"
  | "rechazado"
  | "publicado"
  | "inscripciones_abiertas"
  | "inscripciones_cerradas"
  | "gestion_participantes"
  | "en_aprobacion"
  | "cupos_asignados"
  | "citacion_pendiente"
  | "citado"
  | "en_ejecucion"
  | "pendiente_cierre"
  | "cerrado"
  | "reprogramado"
  | "cancelado"

export const ES: Record<EventStatus, [string, Tone]> = {
  borrador: ["Borrador", "neutral"],
  enviado: ["En revisión", "info"],
  en_revision: ["En revisión", "info"],
  devuelto: ["Requiere ajustes", "amber"],
  ajustado: ["En revisión", "info"],
  pendiente_priorizacion: ["En revisión", "info"],
  aprobado: ["Aprobado", "success"],
  aprobado_condicionado: ["Aprobado", "success"],
  priorizado_otro_periodo: ["Aplazado", "purple"],
  rechazado: ["Rechazado", "red"],
  publicado: ["Aprobado · Publicado", "purple"],
  inscripciones_abiertas: ["Aprobado · En inscripción", "green"],
  inscripciones_cerradas: ["Aprobado · Inscripciones cerradas", "neutral"],
  gestion_participantes: ["Aprobado · Inscripciones cerradas", "blue"],
  en_aprobacion: ["Aprobado · Inscripciones cerradas", "amber"],
  cupos_asignados: ["Aprobado · Pendiente de ejecución", "success"],
  citacion_pendiente: ["Aprobado · Pendiente de ejecución", "orange"],
  citado: ["Aprobado · Pendiente de ejecución", "purple"],
  en_ejecucion: ["Aprobado · Pendiente de asistencia", "blue"],
  pendiente_cierre: ["Aprobado · Pendiente de cierre", "orange"],
  cerrado: ["Finalizado", "success"],
  reprogramado: ["Aplazado", "purple"],
  cancelado: ["Cancelado", "red"],
}

export type EventLifecycleKey =
  | "borrador"
  | "en_revision"
  | "requiere_ajustes"
  | "rechazado"
  | "aprobado_publicado"
  | "aprobado_en_inscripcion"
  | "aprobado_inscripciones_cerradas"
  | "aprobado_pendiente_ejecucion"
  | "aprobado_pendiente_asistencia"
  | "aprobado_pendiente_cierre"
  | "finalizado_satisfactorio"
  | "finalizado_no_satisfactorio"
  | "aplazado"
  | "cancelado"

export interface EventLifecycleView {
  key: EventLifecycleKey
  principal: string
  subestado?: string
  tone: Tone
  step: number
  nextAction: string
}

export function getEventLifecycle(event: GcoEvent, attendanceCount = 0, today = TODAY): EventLifecycleView {
  const date = event.sesiones?.map((s) => s.fecha).filter(Boolean).sort()[0] || event.fecha || ""
  const isPast = Boolean(date && date < today)
  const requiresEnrollment = Boolean((event.model as any)?.requiereInscripcion)

  if (event.estado === "borrador") return { key: "borrador", principal: "Borrador", tone: "neutral", step: 0, nextAction: "Continuar y enviar" }
  if (["enviado", "en_revision", "ajustado", "pendiente_priorizacion"].includes(event.estado)) return { key: "en_revision", principal: "En revisión", tone: "info", step: 1, nextAction: "For+ debe tomar una decisión" }
  if (event.estado === "devuelto") return { key: "requiere_ajustes", principal: "Requiere ajustes", tone: "amber", step: 1, nextAction: "Ver observaciones, ajustar y reenviar" }
  if (event.estado === "rechazado") return { key: "rechazado", principal: "Rechazado", tone: "red", step: 1, nextAction: "Ver observaciones y crear una nueva propuesta" }
  if (["priorizado_otro_periodo", "reprogramado"].includes(event.estado) || event.cierre?.resultado === "aplazado_comite") return { key: "aplazado", principal: "Aplazado", tone: "purple", step: 2, nextAction: "Confirmar nueva fecha o periodo" }
  if (event.estado === "cancelado") return { key: "cancelado", principal: "Cancelado", tone: "red", step: 2, nextAction: "Consultar motivo" }
  if (event.cierre) {
    const ok = event.cierre.resultado === "satisfactorio"
    return { key: ok ? "finalizado_satisfactorio" : "finalizado_no_satisfactorio", principal: "Finalizado", subestado: ok ? "Satisfactorio" : "No satisfactorio", tone: ok ? "success" : "orange", step: 6, nextAction: "Consultar cierre" }
  }
  if (event.estado === "cerrado") return { key: "finalizado_satisfactorio", principal: "Finalizado", subestado: "Satisfactorio", tone: "success", step: 6, nextAction: "Consultar cierre" }
  if (isPast && attendanceCount <= 0) return { key: "aprobado_pendiente_asistencia", principal: "Aprobado", subestado: "Pendiente de confirmación de asistencia", tone: "orange", step: 5, nextAction: "Cargar confirmación de asistencia" }
  if (isPast && attendanceCount > 0) return { key: "aprobado_pendiente_cierre", principal: "Aprobado", subestado: "Pendiente de cierre", tone: "orange", step: 5, nextAction: "Registrar resultado de cierre" }
  if (["en_ejecucion", "pendiente_cierre"].includes(event.estado)) return attendanceCount > 0
    ? { key: "aprobado_pendiente_cierre", principal: "Aprobado", subestado: "Pendiente de cierre", tone: "orange", step: 5, nextAction: "Registrar resultado de cierre" }
    : { key: "aprobado_pendiente_asistencia", principal: "Aprobado", subestado: "Pendiente de confirmación de asistencia", tone: "orange", step: 5, nextAction: "Cargar confirmación de asistencia" }
  if (["cupos_asignados", "citacion_pendiente", "citado"].includes(event.estado)) return { key: "aprobado_pendiente_ejecucion", principal: "Aprobado", subestado: "Pendiente de ejecución", tone: "blue", step: 4, nextAction: "Esperar la fecha de ejecución" }
  if (["inscripciones_cerradas", "gestion_participantes", "en_aprobacion"].includes(event.estado)) return { key: "aprobado_inscripciones_cerradas", principal: "Aprobado", subestado: "Inscripciones cerradas", tone: "amber", step: 3, nextAction: "Gestionar participantes y cupos" }
  if (event.estado === "inscripciones_abiertas") return { key: "aprobado_en_inscripcion", principal: "Aprobado", subestado: "En inscripción", tone: "green", step: 3, nextAction: "Gestionar inscripciones" }
  if (event.estado === "publicado" && requiresEnrollment) return { key: "aprobado_en_inscripcion", principal: "Aprobado", subestado: "En inscripción", tone: "green", step: 3, nextAction: "Abrir o gestionar inscripciones" }
  if (["aprobado", "aprobado_condicionado", "publicado"].includes(event.estado)) return { key: "aprobado_publicado", principal: "Aprobado", subestado: requiresEnrollment ? "Publicado" : "Pendiente de ejecución", tone: "success", step: requiresEnrollment ? 2 : 4, nextAction: requiresEnrollment ? "Publicar y abrir inscripciones" : "Preparar citación" }
  return { key: "en_revision", principal: "En revisión", tone: "info", step: 1, nextAction: "Revisar evento" }
}

/* ---- Estados de solicitud de acceso ---- */
export type AccessStatus =
  | "borrador"
  | "enviada"
  | "revision"
  | "devuelta"
  | "aprobada"
  | "rechazada"
  | "vencida"

export const AS: Record<AccessStatus, [string, Tone]> = {
  borrador: ["Borrador", "neutral"],
  enviada: ["Enviada", "info"],
  revision: ["En revisión", "info"],
  devuelta: ["Devuelta", "amber"],
  aprobada: ["Aprobada", "success"],
  rechazada: ["Rechazada", "red"],
  vencida: ["Vencida", "red"],
}

/* ---- Tipos de actividad y prioridad sugerida ---- */
export type ActivityType =
  | "normativa"
  | "voluntaria"
  | "corporativa"
  | "experiencia"
  | "sensibilizacion"
  | "asesoria"
  | "otras"

export const ACT: Record<ActivityType, [string, string]> = {
  normativa: ["Formación normativa", "Alta"],
  voluntaria: ["Formación voluntaria", "Baja"],
  corporativa: ["Formación corporativa", "Media-Alta"],
  experiencia: ["Experiencia", "Media"],
  sensibilizacion: ["Sensibilización", "Media"],
  asesoria: ["Asesoría", "Baja"],
  otras: ["Otras", "Media"],
}

/* ---- Estructura de sesiones de un evento ---- */
export type EventStructure =
  | "sesion_unica"
  | "programa_secuencial"
  | "grupos_equivalentes"
  | "sesiones_independientes"

/* ============================================================================
 * ENTIDADES
 * ========================================================================== */
export interface User {
  id: string
  nombre: string
  corto: string
  ini: string
  correo: string
  cargo: string
  area: string
  vp: string
  lider: string
  roles: Role[]
  permisos: Permission[]
  foto?: string
}

export interface EventSession {
  id?: string
  nombre: string
  fecha: string
  ini: string
  fin: string
  horaInicio?: string
  horaFin?: string
  modalidad?: string
  lugar?: string
  responsable?: string
  cupos?: string
  publico?: string
  enlace?: string
  estado?: string
}

export interface TraceEntry {
  actor: string
  ts: string
  from: string | null
  to: string
  comentario: string
}

/**
 * Decisión de gobierno del evento (For+). Se llena al aprobar, aprobar con
 * condiciones o priorizar. Es la fuente que consume la pestaña "Revisión For+".
 */
export interface EventReview {
  revisor?: string
  decidedAt?: string
  decision?: string
  /* Ventanas de ejecución (al aprobar) */
  periodoEjecucion?: string
  mesAno?: string
  fechaConfirmada?: string
  fechaPublicacion?: string
  aperturaInscripcion?: string
  cierreInscripcion?: string
  limiteCupos?: string
  limiteCitacion?: string
  limiteCierre?: string
  observaciones?: string
  /* Aprobación con condiciones */
  condiciones?: string
  condResponsable?: string
  condFechaLimite?: string
  condRequiereRevision?: boolean
  /* Priorización para otro periodo */
  periodoDestino?: string
  motivoPriorizacion?: string
  fechaEstimada?: string
  observacionPriorizacion?: string
}

export type EventPriority = "Alta" | "Media-Alta" | "Media" | "Baja" | ""

export type EventClosureResult = "satisfactorio" | "no_satisfactorio" | "rechazado_comite" | "aplazado_comite"

export interface EventClosure {
  resultado: EventClosureResult
  comentario?: string
  asistentesCargados: boolean
  registradoPor: string
  registradoAt: string
}

export interface GcoEvent {
  id: string
  nombre: string
  area: string
  tipo: ActivityType | ""
  estado: EventStatus
  cruce: boolean
  periodo: Period
  responsable: string
  createdBy: string
  createdAt: string
  updatedAt: string
  fecha: string
  sesiones: EventSession[]
  /** Prioridad sugerida/asignada (deriva del tipo pero puede editarse en revisión). */
  prioridad?: EventPriority
  /** Contadores de participación (para columnas de bandeja). */
  publicoObjetivo?: number
  cupos?: number
  inscritos?: number
  aprobados?: number
  citados?: number
  /** Decisión de gobierno For+. */
  review?: EventReview
  /** Resultado final reportado por el dueño del evento. */
  cierre?: EventClosure
  /** Modelo completo del formulario cuando el evento fue creado desde la app. */
  model: Record<string, unknown> | null
  traza: TraceEntry[]
  /** Conserva la planeación original para analítica de saturación, sin cargar horas al colaborador. */
  reprogramaciones?: EventRescheduleRecord[]
  /** Ventana controlada por el área promotora para que participantes confirmen asistencia. */
  confirmacionAsistenciaHabilitada?: boolean
}

export interface AccessRequest {
  id: string
  solicitante: string
  /* Datos automáticos del perfil (se copian al crear para trazabilidad) */
  correo?: string
  cargo?: string
  area?: string
  vp?: string
  comunidad: string
  /** Aplica cuando se solicita crear una nueva Área promotora. */
  tipoSolicitud?: 'rol_existente' | 'crear_area'
  personaGestora?: string
  descripcionAreaPromotora?: string
  anoMetaInicial?: number
  horasProyectadasAnuales?: number
  tipos: string[]
  /** Permisos solicitados (códigos de REQ_ROLES). */
  roles: string[]
  estado: AccessStatus
  responsable: string
  fechaInicio: string
  /** Fecha final o vigencia (texto libre: fecha o "Indefinida"). */
  vigencia: string
  justificacion: string
  observaciones: string
  /** Observaciones adicionales del solicitante. */
  observacionesSolicitante?: string
  adjuntos?: string[]
  /** Definidos por For+ al aprobar. */
  permisosFinales?: string[]
  vigenciaFinal?: string
  updatedAt?: string
  createdAt: string
  traza: TraceEntry[]
}

/** Permiso vigente concedido a un usuario tras aprobar una solicitud. */
export interface Grant {
  reqId: string
  comunidad: string
  permisos: string[]
  vigencia: string
  ts: string
}

export type EnrollmentApprovalState = "no_requiere" | "pendiente" | "aprobada" | "rechazada"
export type EnrollmentStatus = "inscrito" | "cancelado" | "confirmado" | "rechazado"
export type SeatStatus = "sin_asignar" | "aprobado" | "rechazado" | "liberado" | "pendiente"
export type CitationStatus = "pendiente" | "programada" | "enviada" | "parcial" | "error" | "cancelada"
export type AttendanceStatus = "pendiente" | "asistio" | "no_asistio" | "parcial" | "excusado" | "cancelo_previamente"

export interface Attachment {
  id: string
  nombre: string
  tipo: string
  tamano: number
  urlTemporal?: string
  fechaCarga: string
  cargadoPor: string
  estadoValidacion: "pendiente" | "valido" | "rechazado"
}

export interface Enrollment {
  id: string
  eventId: string
  userId: string
  sessionIds: string[]
  createdAt: string
  fechaInscripcion: string
  estadoInscripcion: EnrollmentStatus
  motivoInteres?: string
  comentariosNecesidades?: string
  confirmaDisponibilidad: boolean
  aceptaPoliticaCancelacion: boolean
  aceptaNoGarantiaCupo: boolean
  capacidadAntes: number
  capacidadProyectada: number
  cruceDetectado: boolean
  /** Evento con el que se cruza la agenda, cuando aplica. */
  eventoCruceNombre?: string
  approvalState: EnrollmentApprovalState
  estadoCupo: SeatStatus
  motivoRechazo?: string
  fechaCancelacion?: string
  motivoCancelacion?: string
  liderNotificado: boolean
  fechaNotificacionLider?: string
  estadoCitacion: CitationStatus
  estadoAsistencia: AttendanceStatus
}

export type Approver = "lider_directo" | "aprobador_especifico" | "varios" | "lider_mas_adicional"
export interface ApprovalResponse {
  approver: string
  decision: "aprobada" | "rechazada" | "reprogramada"
  ts: string
  observacion?: string
  nuevaFecha?: string
  nuevaHora?: string
}
export interface ApprovalRequest {
  id: string
  eventId: string
  enrollmentIds: string[]
  userIds: string[]
  approverType: Approver
  approvers: string[]
  correosAprobadores: string[]
  regla: "cualquiera" | "todos"
  fechaLimite: string
  instrucciones: string
  observacionObligatoriaAprobar: boolean
  recordatorios: boolean
  frecuenciaRecordatorio?: string
  maxRecordatorios?: number
  numeroRecordatorios: number
  fechaUltimoRecordatorio?: string
  escalado: boolean
  aprobadorAlterno?: string
  comportamientoAlVencer: "rechazar" | "escalar" | "mantener_pendiente"
  estado: "pendiente" | "aprobada" | "rechazada" | "vencida" | "reasignada"
  respuestas: ApprovalResponse[]
  createdBy: string
  createdAt: string
  fechaRespuesta?: string
}

export interface Citation {
  id: string; eventId: string; sessionId: string; enrollmentId: string; userId: string
  organizerId: string; tipo: "manual" | "automatica"; estado: CitationStatus
  fechaProgramada?: string; fechaEnviada?: string; asunto: string; cuerpo: string
  link?: string; location?: string; error?: string; respuestaCalendario?: "aceptada" | "rechazada" | "tentativa"
}
export interface Attendance {
  id: string; eventId: string; sessionId: string; userId: string; estado: AttendanceStatus
  /** Confirmación del participante durante la ventana habilitada. */
  confirmadaPorParticipante?: boolean
  minutosAsistidos: number; justificacion?: string; evidencia?: string; fuente: "manual" | "excel" | "teams" | "qr"
  fechaRegistro: string; registradoPor: string
}
export interface TacticalValidation {
  id: string; eventId: string; enrollmentId: string; userId: string; grupoOperativo?: string
  responsableId: string; estado: "pendiente" | "autorizada" | "no_autorizada"; fechaSolicitud: string
  fechaLimite?: string; fechaRespuesta?: string; observacion?: string
}
export interface Publication {
  id: string; eventId: string; canal: string; piezaId?: string; estado: "borrador" | "programada" | "publicada" | "pausada"
  fechaPrevista?: string; fechaReal?: string; responsableId: string; observaciones?: string
}
export interface CapacityStandard {
  id: string; nombre: string; horasAnuales: number; horasMensuales: number; poblacionAplicable: string
  umbralSaludable: number; umbralPreventivo: number; umbralAltaSaturacion: number; umbralSobreCapacidad: number
  vigenciaInicio: string; vigenciaFin?: string
}

export interface PromoterAreaCapacity {
  id: string
  area: string
  ano: number
  horasProyectadasAnuales: number
  createdByArea: boolean
  updatedBy: string
  updatedAt: string
}

export interface CapacityPolicy {
  ano: number
  horasAnualesPorColaborador: number
  updatedBy: string
  updatedAt: string
}

export interface EventRescheduleRecord {
  fromPeriod: string
  toPeriod: string
  originalDate?: string
  newDate?: string
  plannedHours: number
  reason: string
  recordedAt: string
  recordedBy: string
}

export interface PeriodConfiguration {
  id: string; nombre: string; mes: number; ano: number; fechaLimiteRegistro: string; fechaRevisionForPlus: string
  fechaPublicacion: string; fechaAperturaInscripcion: string; fechaCierreInscripcion: string; fechaLimiteCupos: string
  fechaLimiteCitacion: string; fechaLimiteCierre: string; estado: "borrador" | "activo" | "cerrado"
}

export type NotificationKind = "evento_recibido" | "recordatorio" | "informativa" | "aprobacion"

export interface Notification {
  id: string
  kind: NotificationKind
  destinatarioRol: Role
  destinatarioCorreo?: string
  remitente?: string
  asunto?: string
  activador?: string
  titulo: string
  descripcion: string
  requiereAccion: boolean
  fallida: boolean
  leida: boolean
  fecha: string
  rel?: string
  preheader?: string
  cuerpo?: string
  ctaLabel?: string
  processOrder?: number
  processLabel?: string
  esPlantilla?: boolean
}

export interface AuditEntry {
  id: string
  ts: string
  actor: string
  action: string
  entity: string
  entityId: string
  after?: string
  comment?: string
}

export interface Session {
  userId: string
  role: Role
  periodo: Period
  menuCollapsed: boolean
  booted: boolean
}

export interface GcoState {
  version: number
  session: Session
  events: GcoEvent[]
  accessRequests: AccessRequest[]
  enrollments: Enrollment[]
  approvals: ApprovalRequest[]
  citations: Citation[]
  attendance: Attendance[]
  tacticalValidations: TacticalValidation[]
  publications: Publication[]
  capacityStandards: CapacityStandard[]
  promoterAreaCapacities: PromoterAreaCapacity[]
  capacityPolicies: CapacityPolicy[]
  periodConfigurations: PeriodConfiguration[]
  notifications: Notification[]
  audit: AuditEntry[]
  periodosConfig: Record<string, boolean>
  /** Permisos vigentes por nombre de solicitante (persisten al recargar). */
  grants: Record<string, Grant[]>
}

/* ============================================================================
 * CATÁLOGOS SIMULADOS
 * ========================================================================== */
export const USERS: Record<string, User> = {
  daniel: {
    id: "daniel",
    nombre: "Daniel Marín",
    corto: "Daniel",
    ini: "DM",
    correo: "daniel.marin@sistecredito.com",
    cargo: "Analista de Operaciones",
    area: "Contact Center",
    vp: "Vicepresidencia de Operaciones",
    lider: "Alejandro Gómez",
    roles: [Role.Colaborador],
    permisos: ["Ver calendario", "Inscribirme a eventos", "Consultar mi capacidad"],
    foto: "/placeholder-user.jpg",
  },
  laura: {
    id: "laura",
    nombre: "Laura Roldán",
    corto: "Laura",
    ini: "LR",
    correo: "laura.roldan@sistecredito.com",
    cargo: "Analista de Riesgos",
    area: "Riesgos de Crédito",
    vp: "Vicepresidencia de Riesgos",
    lider: "Alejandro Gómez",
    roles: [Role.Colaborador, Role.Lider],
    permisos: ["Ver calendario", "Ver mi equipo", "Consultar capacidad del equipo"],
    foto: "/placeholder-user.jpg",
  },
  alejandro: {
    id: "alejandro",
    nombre: "Alejandro Gómez",
    corto: "Alejandro",
    ini: "AG",
    correo: "alejandro.gomez@sistecredito.com",
    cargo: "Líder de Calidad y Automatización",
    area: "Tecnología",
    vp: "Vicepresidencia de Tecnología",
    lider: "Carolina Restrepo",
    roles: [Role.Colaborador, Role.Lider],
    permisos: ["Ver calendario", "Ver mi equipo", "Responder aprobaciones", "Consultar capacidad del equipo"],
    foto: "/placeholder-user.jpg",
  },
  sandra: { id:"sandra", nombre:"Sandra Roldán", corto:"Sandra", ini:"SR", correo:"sandra.roldan@sistecredito.com", cargo:"Coordinadora de Operaciones", area:"Operaciones", vp:"Vicepresidencia de Operaciones", lider:"Alejandro Gómez", roles:[Role.Colaborador], permisos:["Ver calendario","Inscribirme a eventos"], foto:"/placeholder-user.jpg" },
  mario: { id:"mario", nombre:"Mario Franco", corto:"Mario", ini:"MF", correo:"mario.franco@sistecredito.com", cargo:"Especialista de Riesgos", area:"Riesgos de Crédito", vp:"Vicepresidencia de Riesgos", lider:"Alejandro Gómez", roles:[Role.Colaborador], permisos:["Ver calendario","Inscribirme a eventos"], foto:"/placeholder-user.jpg" },
  juliana: { id:"juliana", nombre:"Juliana González", corto:"Juliana", ini:"JG", correo:"juliana.gonzalez@sistecredito.com", cargo:"Analista Senior", area:"Tecnología", vp:"Vicepresidencia de Tecnología", lider:"Alejandro Gómez", roles:[Role.Colaborador], permisos:["Ver calendario","Inscribirme a eventos"], foto:"/placeholder-user.jpg" },

  carolina: {
    id: "carolina",
    nombre: "Carolina Restrepo",
    corto: "Carolina",
    ini: "CR",
    correo: "carolina.restrepo@sistecredito.com",
    cargo: "Analista de Transformación",
    area: "For+ / Formación",
    vp: "Vicepresidencia de Talento Humano y Corporativa",
    lider: "Laura Roldán",
    roles: [Role.Colaborador, Role.AreaPromotora],
    permisos: ["Crear eventos", "Gestionar inscritos", "Registrar asistencia"],
    foto: "/placeholder-user.jpg",
  },
  valeria: {
    id: "valeria",
    nombre: "Valeria Torres",
    corto: "Valeria",
    ini: "VT",
    correo: "valeria.torres@sistecredito.com",
    cargo: "Analista For+",
    area: "For+ / Formación",
    vp: "Vicepresidencia de Talento Humano y Corporativa",
    lider: "Carolina Restrepo",
    roles: [Role.Colaborador, Role.ForPlus],
    permisos: ["Revisar y aprobar eventos", "Gestionar accesos", "Consultar capacidad organizacional", "Consultar analítica"],
    foto: "/placeholder-user.jpg",
  },
}

export const AREAS = [
  "For+ / Formación",
  "Bienestar",
  "Vía Jay / Agilismo",
  "Makers / Nexus",
  "GIRO / Innovación",
  "SST",
  "Sostenibilidad y RS",
  "PDP",
  "Cumplimiento",
  "Riesgos Corporativos",
  "Seguridad de la Información",
  "Analítica",
  "Comunidad Nexus / Makers",
  "Cultura y Desarrollo",
]

export const PEOPLE = [
  "Laura Roldán",
  "Carolina Restrepo",
  "Mario Franco",
  "Pamela Brand",
  "Jeison Monsalve",
  "Sandra Roldán",
  "Juliana González",
  "Nicolás Vargas",
]

/** Cargos provenientes del Directorio Activo simulado. */
export const CARGOS_DIRECTORIO = [
  "Analista",
  "Analista Senior",
  "Asesor de servicio",
  "Especialista",
  "Líder de equipo",
  "Coordinador",
  "Jefe de área",
  "Gerente",
  "Analista de Transformación",
  "Líder de Calidad y Automatización",
]

export const SPACE_TYPES = [
  "Formación normativa",
  "Formación voluntaria",
  "Formación corporativa",
  "Experiencia",
  "Sensibilización",
  "Asesoría",
]

export const COMUNIDADES = [
  "Agilismo (Vía Jay)",
  "Comunidad Nexus / Makers",
  "GIRO / Innovación",
  "Bienestar",
  "SST",
  "Sostenibilidad y RS",
  "Cumplimiento",
  "Analítica",
  "Otra (especificar)",
]

export const REQ_ROLES: [string, string][] = [
  ["crear", "Crear eventos"],
  ["inscritos", "Gestionar inscritos"],
  ["cupos", "Aprobar cupos"],
  ["asistencia", "Registrar asistencia"],
  ["analitica", "Consultar analítica"],
]

/** Eventos existentes usados para detectar cruces al programar. */
export const EXISTING_CROSS = [
  { name: "Café con los que saben", fecha: "2026-08-14", ini: "09:00", fin: "11:00" },
]

/* ---- Capacidad (Ley 1857 de 2017 / Decreto 1072 de 2015) ---- */
export const CAPACIDAD_ANUAL_HORAS = 240
export const CAPACIDAD_MENSUAL_HORAS = 20

/**
 * Fecha de referencia de la simulación ("hoy"). Se usa como reloj determinista
 * para cálculos de ANS y vencimientos, evitando dependencias de Date.now() en
 * render (que romperían la hidratación).
 */
export const TODAY = "2026-07-21"

/** Días de ANS para revisión de un evento enviado antes de considerarse vencido. */
export const ANS_DIAS_REVISION = 3

/** Diferencia en días entre dos fechas ISO (a - b). */
export function daysBetween(aISO: string, bISO: string): number {
  const a = new Date(aISO.slice(0, 10)).getTime()
  const b = new Date(bISO.slice(0, 10)).getTime()
  return Math.round((a - b) / 86400000)
}

/* ============================================================================
 * REPOSITORIO · CAPACIDAD ORGANIZACIONAL (Mapa de saturación consolidado)
 * Fuente de los indicadores de capacidad mostrados en el panel de gobierno.
 * ========================================================================== */
export interface AreaSaturacion {
  area: string
  vp: string
  pct: number
}

export interface CapacitySnapshot {
  colaboradores: number
  horasMes: number
  horasComprometidas: number
  horasDisponibles: number
  /** Índice de Capacidad Organizacional Disponible (ocupación %). */
  icod: number
  /** Colaboradores en riesgo moderado/alto (preventivos). */
  preventivas: number
  /** Colaboradores sobre capacidad (críticos). */
  criticas: number
  /** Ranking de áreas por nivel de ocupación (desc). */
  areas: AreaSaturacion[]
}

export const CAPACITY_SNAPSHOT: CapacitySnapshot = {
  colaboradores: 1235,
  horasMes: 20000,
  horasComprometidas: 17250,
  horasDisponibles: 2750,
  icod: 86,
  preventivas: 182,
  criticas: 32,
  areas: [
    { area: "Riesgos de Crédito", vp: "Vicepresidencia de Riesgos", pct: 118 },
    { area: "Cobranza", vp: "Vicepresidencia Comercial", pct: 108 },
    { area: "Tecnología · Desarrollo", vp: "Vicepresidencia de Tecnología", pct: 102 },
    { area: "Operaciones", vp: "Vicepresidencia de Operaciones", pct: 89 },
    { area: "Servicio al Cliente", vp: "Vicepresidencia de Operaciones", pct: 85 },
  ],
}

/* ============================================================================
 * REPOSITORIO · AGENDA DEL PERIODO (hitos de planeación For+)
 * ========================================================================== */
export interface AgendaHitos {
  fechaCorte: string
  sesionPriorizacion: string
  fechaPublicacion: string
  inscripcionesAbiertas: number
}

export const AGENDA_BY_PERIOD: Record<Period, AgendaHitos> = {
  "Julio 2026": {
    fechaCorte: "30 jun 2026",
    sesionPriorizacion: "Jue 26 jun · 3:00 p. m.",
    fechaPublicacion: "5 jul 2026",
    inscripcionesAbiertas: 4,
  },
  "Agosto 2026": {
    fechaCorte: "30 jul 2026",
    sesionPriorizacion: "Jue 24 jul · 3:00 p. m.",
    fechaPublicacion: "5 ago 2026",
    inscripcionesAbiertas: 6,
  },
  "Septiembre 2026": {
    fechaCorte: "29 ago 2026",
    sesionPriorizacion: "Jue 27 ago · 3:00 p. m.",
    fechaPublicacion: "4 sep 2026",
    inscripcionesAbiertas: 0,
  },
  "Octubre 2026": {
    fechaCorte: "29 sep 2026",
    sesionPriorizacion: "Jue 24 sep · 3:00 p. m.",
    fechaPublicacion: "5 oct 2026",
    inscripcionesAbiertas: 0,
  },
}

/* ============================================================================
 * REPOSITORIO · EQUIPO DEL LÍDER
 * Colaboradores a cargo de un líder, con su capacidad (Ley 1857 de 2017) y su
 * participación en la agenda del periodo. Alimenta el Home del Líder y la
 * pantalla "Mi equipo". El líder no crea eventos: acompaña, aprueba cupos de
 * su gente y vigila que nadie se sature.
 * ========================================================================== */
export type TeamRisk = "saludable" | "moderado" | "critico"

export interface TeamMember {
  id: string
  nombre: string
  ini: string
  cargo: string
  /** Líder directo (para filtrar el equipo por líder activo). */
  lider: string
  /** Horas de formación comprometidas en el mes en curso. */
  horasMes: number
  /** Inscripciones activas del colaborador en el periodo. */
  inscripciones: number
  /** Inscripciones de este colaborador pendientes de aprobación del líder. */
  pendientes: number
  /** Asistencia histórica a eventos (%). */
  asistencia: number
}

/** Equipo simulado del líder de demostración Alejandro Gómez. */
export const TEAM: TeamMember[] = [
  { id: "tm-laura", nombre: "Laura Roldán", ini: "LR", cargo: "Analista de Riesgos", lider: "Alejandro Gómez", horasMes: 18, inscripciones: 2, pendientes: 1, asistencia: 90 },
  { id: "tm-daniel", nombre: "Daniel Marín", ini: "DM", cargo: "Analista de Operaciones", lider: "Alejandro Gómez", horasMes: 10, inscripciones: 3, pendientes: 1, asistencia: 92 },
  { id: "tm-sandra", nombre: "Sandra Roldán", ini: "SR", cargo: "Coordinadora de Operaciones", lider: "Alejandro Gómez", horasMes: 13, inscripciones: 2, pendientes: 0, asistencia: 88 },
  { id: "tm-mario", nombre: "Mario Franco", ini: "MF", cargo: "Especialista de Riesgos", lider: "Alejandro Gómez", horasMes: 16, inscripciones: 2, pendientes: 0, asistencia: 81 },
  { id: "tm-juliana", nombre: "Juliana González", ini: "JG", cargo: "Analista Senior", lider: "Alejandro Gómez", horasMes: 11, inscripciones: 2, pendientes: 1, asistencia: 95 },
]

/** Nivel de riesgo por saturación mensual (relativo al tope de Ley 1857). */
export function teamRisk(horasMes: number): [TeamRisk, Tone] {
  if (horasMes > CAPACIDAD_MENSUAL_HORAS) return ["critico", "red"]
  if (horasMes >= CAPACIDAD_MENSUAL_HORAS * 0.75) return ["moderado", "amber"]
  return ["saludable", "green"]
}

export const TEAM_RISK_LABEL: Record<TeamRisk, string> = {
  saludable: "Saludable",
  moderado: "Riesgo moderado",
  critico: "Sobre capacidad",
}

/* ============================================================================
 * UTILIDADES DE ID / TIEMPO
 * ========================================================================== */
let _seq = 0
export const nowISO = () => new Date().toISOString()
export const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(_seq++).toString(36)}`

/* ============================================================================
 * SEED — estado inicial simulado
 * ========================================================================== */
export const SCHEMA = 19

function ev(
  id: string,
  nombre: string,
  area: string,
  tipo: ActivityType | "",
  estado: EventStatus,
  cruce: boolean,
  extra?: Partial<GcoEvent>,
): GcoEvent {
  const prioridad = (tipo ? (ACT[tipo][1] as EventPriority) : "") as EventPriority
  return {
    id,
    nombre,
    area,
    tipo,
    estado,
    cruce: !!cruce,
    periodo: "Agosto 2026",
    responsable: "Laura Roldán",
    createdBy: "carolina",
    createdAt: "2026-07-15T10:00:00Z",
    updatedAt: "2026-07-15T10:00:00Z",
    fecha: "2026-08-20",
    sesiones: [],
    prioridad,
    publicoObjetivo: 120,
    cupos: 40,
    inscritos: 0,
    aprobados: 0,
    citados: 0,
    model: null,
    traza: [
      { actor: "Sistema", ts: "2026-07-15T10:00:00Z", from: null, to: estado, comentario: "Semilla" },
    ],
    ...extra,
  }
}

function ar(
  id: string,
  solicitante: string,
  comunidad: string,
  roles: string[],
  estado: AccessStatus,
  responsable: string,
  fechaInicio: string,
  vigencia: string,
  obs?: string,
): AccessRequest {
  const tz: TraceEntry[] = [
    { actor: solicitante, ts: fechaInicio + "T09:00:00Z", from: null, to: "enviada", comentario: "Envío a For+" },
  ]
  if (estado !== "enviada") {
    tz.push({
      actor: "For+",
      ts: fechaInicio + "T15:00:00Z",
      from: "enviada",
      to: estado,
      comentario: obs || `Estado: ${estado}`,
    })
  }
  return {
    id,
    solicitante,
    correo: "daniel.marin@sistecredito.com",
    cargo: "Analista de Operaciones",
    area: "Contact Center",
    vp: "Vicepresidencia de Operaciones",
    comunidad,
    tipos: ["Formación voluntaria"],
    roles,
    estado,
    responsable,
    fechaInicio,
    vigencia,
    justificacion: "Gestionar espacios de la comunidad.",
    observaciones: obs || "",
    permisosFinales: estado === "aprobada" ? roles : undefined,
    vigenciaFinal: estado === "aprobada" ? vigencia : undefined,
    updatedAt: fechaInicio + "T15:00:00Z",
    createdAt: fechaInicio + "T09:00:00Z",
    traza: tz,
  }
}

function no(
  kind: NotificationKind,
  rol: Role,
  titulo: string,
  descripcion: string,
  req: boolean,
  fallida: boolean,
  rel?: string,
): Notification {
  return {
    id: uid("N"),
    kind,
    destinatarioRol: rol,
    titulo,
    descripcion,
    requiereAccion: req,
    fallida: !!fallida,
    leida: false,
    fecha: nowISO(),
    rel,
  }
}

export function seed(): GcoState {
  return {
    version: SCHEMA,
    session: { userId: "valeria", role: Role.ForPlus, periodo: "Agosto 2026", menuCollapsed: false, booted: false },
    events: [
      ...Array.from({ length: 12 }, (_, monthIndex): GcoEvent => {
        const month = String(monthIndex + 1).padStart(2, '0')
        const eventId = `EVT-2026-CONF-${month}`
        const date = `2026-${month}-15`
        const monthName = new Date(2026, monthIndex, 15).toLocaleDateString('es-CO', { month: 'long' })
        return ev(eventId, `Simulación de confirmación de asistencia — ${monthName}`, "Bienestar", "experiencia", "en_ejecucion", false, {
          fecha: date,
          periodo: `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} 2026`,
          confirmacionAsistenciaHabilitada: true,
          sesiones: [{ nombre:"Sesión principal", fecha:date, ini:"09:00", fin:"11:00", horaInicio:"09:00", horaFin:"11:00", modalidad:"Presencial", lugar:"Auditorio principal", responsable:"Carolina Restrepo", cupos:"80" }],
          model:{ obligatorio:false, invitadosIds:["daniel","alejandro"], invitadosCorreos:["daniel.marin@sistecredito.com","alejandro.gomez@sistecredito.com"], confirmacionAsistenciaHabilitada:true, demoConfirmacionSiempreActiva:true, objetivo:"Simular la confirmación de asistencia desde el calendario del colaborador y del líder.", descripcion:"Evento demostrativo disponible en cada mes de 2026. La ventana permanece activa solo para fines de demostración." }
        })
      }),
      ev("EVT-2026-EXEC-001", "Taller en ejecución — Confirmación de asistencia", "For+ / Formación", "corporativa", "en_ejecucion", false, { createdBy:"carolina", fecha:"2026-08-05", periodo:"Agosto 2026", confirmacionAsistenciaHabilitada:false, publicoObjetivo:4, sesiones:[{nombre:"Sesión principal",fecha:"2026-08-05",ini:"08:00",fin:"17:00",horaInicio:"08:00",horaFin:"17:00",modalidad:"Presencial",lugar:"Auditorio PeopleOps",responsable:"Carolina Restrepo",cupos:"20"}], model:{obligatorio:false,requiereInscripcion:false,confirmacionAsistenciaHabilitada:false,invitadosIds:["daniel","alejandro","laura","sandra"],invitadosCorreos:["daniel.marin@sistecredito.com","alejandro.gomez@sistecredito.com","laura.roldan@sistecredito.com","sandra.roldan@sistecredito.com"],objetivo:"Validar la gestión de un evento en ejecución y la activación de la confirmación de asistencia.",descripcion:"Evento demostrativo para el rol Área Promotora. Al abrirlo se visualizan sus datos, invitados y el botón Habilitar confirmación."} }),
      ev("EVT-2026-0142", "Café con los que saben — Agosto", "For+ / Formación", "voluntaria", "inscripciones_abiertas", false, { fecha: "2026-08-06", model: { obligatorio: false, objetivo: "Compartir conocimiento práctico entre equipos.", descripcion: "Espacio voluntario para compartir conocimientos prácticos.", piezaEvento: { id:"PIE-142", nombre:"cafe-con-los-que-saben.jpg", tipo:"image/jpeg", tamano:245000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0148", "Reinducción SG-SST", "SST", "normativa", "inscripciones_abiertas", false, { createdBy:"valeria", fecha: "2026-08-10", model: { obligatorio: true, objetivo: "Actualizar conocimientos obligatorios de SG-SST.", descripcion: "Reinducción obligatoria en seguridad y salud en el trabajo.", piezaEvento: { id:"PIE-148", nombre:"reinduccion-sst.jpg", tipo:"image/jpeg", tamano:230000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0155", "Diplomado en Liderazgo", "For+ / Formación", "corporativa", "publicado", false, { createdBy:"valeria", fecha: "2026-08-13", model: { obligatorio: true, invitadosIds:["daniel","alejandro"], invitadosCorreos:["daniel.marin@sistecredito.com","alejandro.gomez@sistecredito.com"], objetivo: "Fortalecer habilidades de liderazgo.", descripcion: "Programa corporativo para fortalecer habilidades de liderazgo.", piezaEvento: { id:"PIE-155", nombre:"liderazgo.jpg", tipo:"image/jpeg", tamano:260000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0160", "Asesoría financiera personal", "Bienestar", "asesoria", "inscripciones_abiertas", false, { createdBy:"valeria", fecha: "2026-08-18", model: { obligatorio: false, objetivo: "Brindar herramientas para decisiones financieras saludables.", descripcion: "Asesoría con aliado experto en finanzas personales.", piezaEvento: { id:"PIE-160", nombre:"finanzas.jpg", tipo:"image/jpeg", tamano:210000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0161", "Experiencia de innovación", "GIRO / Innovación", "experiencia", "inscripciones_abiertas", false, { createdBy:"valeria", fecha: "2026-08-20", model: { obligatorio: false, objetivo: "Promover creatividad e innovación colaborativa.", descripcion: "Experiencia participativa de innovación y creatividad.", piezaEvento: { id:"PIE-161", nombre:"innovacion.jpg", tipo:"image/jpeg", tamano:220000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0139", "Jornada de bienestar julio", "Bienestar", "experiencia", "pendiente_cierre", false, { fecha: "2026-07-10", periodo: "Julio 2026" }),
      ev("EVT-2026-0132", "Sensibilización inclusión", "Sostenibilidad y RS", "sensibilizacion", "inscripciones_abiertas", false, { createdBy:"valeria", fecha: "2026-08-24", model: { obligatorio: false, objetivo: "Fortalecer prácticas de inclusión y respeto.", descripcion: "Sensibilización sobre inclusión y respeto en el entorno laboral.", piezaEvento: { id:"PIE-132", nombre:"inclusion.jpg", tipo:"image/jpeg", tamano:205000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0170", "Otra actividad: Feria de comunidades", "Vía Jay / Agilismo", "otras", "inscripciones_abiertas", false, { createdBy:"valeria", fecha: "2026-08-27", model: { obligatorio: false, tipoOtro: "Feria de comunidades", objetivo: "Conectar comunidades internas y compartir iniciativas.", descripcion: "Encuentro abierto de comunidades internas.", piezaEvento: { id:"PIE-170", nombre:"feria-comunidades.jpg", tipo:"image/jpeg", tamano:240000, urlTemporal:"/placeholder.jpg", fechaCarga:"2026-07-15", cargadoPor:"carolina", estadoValidacion:"valido" } } }),
      ev("EVT-2026-0171", "Taller crítico de riesgos", "Riesgos Corporativos", "corporativa", "en_revision", true),
      ev("EVT-2026-0190", "Evento aprobado pendiente de publicación", "For+ / Formación", "corporativa", "aprobado", false, { createdBy:"carolina", fecha:"2026-09-12", periodo:"Septiembre 2026", review:{ decision:"aprobado", observaciones:"Aprobado por el Comité de Capacidad Organizacional." }, model:{ obligatorio:false, requiereInscripcion:true, objetivo:"Demostrar el flujo de publicación posterior a la aprobación del Comité.", descripcion:"Evento aprobado sin pieza gráfica. El botón Publicar evento debe permanecer bloqueado hasta cargar la imagen." } }),
      ev("EVT-2026-0172", "Taller de servicio al cliente", "Operaciones", "voluntaria", "inscripciones_cerradas", false, { fecha:"2026-08-22", model:{ obligatorio:false, objetivo:"Fortalecer habilidades de servicio.", descripcion:"Taller práctico de atención al cliente.", requiereInscripcion:true, piezaEvento:{id:"PIE-172",nombre:"servicio.jpg",tipo:"image/jpeg",tamano:180000,urlTemporal:"/placeholder.jpg",fechaCarga:"2026-07-15",cargadoPor:"carolina",estadoValidacion:"valido"}} }),
      ev("EVT-2026-0173", "Actualización de procesos", "Operaciones", "corporativa", "cupos_asignados", false, { fecha:"2026-08-28", model:{ obligatorio:true, invitadosIds:["daniel","sandra"], invitadosCorreos:["daniel.marin@sistecredito.com","sandra.roldan@sistecredito.com"], objetivo:"Actualizar procesos operativos.", descripcion:"Espacio obligatorio de actualización.", requiereInscripcion:true, piezaEvento:{id:"PIE-173",nombre:"procesos.jpg",tipo:"image/jpeg",tamano:190000,urlTemporal:"/placeholder.jpg",fechaCarga:"2026-07-15",cargadoPor:"carolina",estadoValidacion:"valido"}} }),
      ev("EVT-2026-0128", "Encuentro de cultura", "Talento Humano", "sensibilizacion", "en_ejecucion", false, { createdBy:"valeria", fecha:"2026-07-18", periodo:"Julio 2026", model:{ obligatorio:false, objetivo:"Fortalecer la cultura organizacional.", descripcion:"Encuentro de cultura.", piezaEvento:{id:"PIE-128",nombre:"cultura.jpg",tipo:"image/jpeg",tamano:190000,urlTemporal:"/placeholder.jpg",fechaCarga:"2026-06-15",cargadoPor:"carolina",estadoValidacion:"valido"}} }),
      // Ejemplos del recorrido completo para explicar la cronología del área promotora.
      ev("EVT-2026-0180", "Laboratorio de aprendizaje", "For+ / Formación", "voluntaria", "borrador", false, { fecha:"2026-08-03", model:{ obligatorio:false, objetivo:"Diseñar una experiencia de aprendizaje.", descripcion:"Ejemplo en borrador pendiente de completar." } }),
      ev("EVT-2026-0181", "Conversatorio de cultura", "Cultura y Desarrollo", "sensibilizacion", "devuelto", false, { fecha:"2026-08-05", review:{ decision:"ajustes", observaciones:"Ajustar el público objetivo y adjuntar la pieza gráfica antes de reenviar." }, model:{ obligatorio:false, objetivo:"Fortalecer conversaciones de cultura.", descripcion:"Evento devuelto por For+ para ajustes." } }),
      ev("EVT-2026-0182", "Taller de liderazgo consciente", "For+ / Formación", "corporativa", "rechazado", false, { fecha:"2026-08-07", review:{ decision:"rechazado", observaciones:"No continúa en este periodo porque se superpone con la ruta corporativa de liderazgo." }, model:{ obligatorio:false, objetivo:"Fortalecer habilidades de liderazgo.", descripcion:"Ejemplo rechazado con observaciones del comité." } }),
      ev("EVT-2026-0183", "Encuentro de comunidades", "Comunidad Nexus / Makers", "experiencia", "reprogramado", false, { fecha:"2026-08-12", review:{ decision:"aplazado", fechaConfirmada:"2026-09-09", observaciones:"For+ propone moverlo al 9 de septiembre a las 2:00 p. m. por disponibilidad organizacional." }, model:{ obligatorio:false, horaPropuesta:"14:00", objetivo:"Conectar comunidades internas.", descripcion:"Evento aplazado con fecha, hora y comentarios propuestos por For+." } }),
      ev("EVT-2026-0184", "Formación en protección de datos", "Cumplimiento", "normativa", "aprobado", false, { fecha:"2026-08-14", model:{ obligatorio:true, objetivo:"Actualizar lineamientos de protección de datos.", descripcion:"Evento aprobado, pendiente de publicación." } }),
      ev("EVT-2026-0185", "Semana de hábitos saludables", "Bienestar", "experiencia", "inscripciones_cerradas", false, { fecha:"2026-08-19", model:{ obligatorio:false, requiereInscripcion:true, objetivo:"Promover hábitos saludables.", descripcion:"Inscripciones cerradas; pendiente de ejecución." } }),
      ev("EVT-2026-0186", "Charla de seguridad digital", "Seguridad de la Información", "sensibilizacion", "cerrado", false, { fecha:"2026-08-21", periodo:"Agosto 2026", publicoObjetivo:6, cupos:5, inscritos:6, aprobados:6, citados:6, sesiones:[{ nombre:"Charla de seguridad digital", fecha:"2026-08-21", ini:"09:00", fin:"11:00", horaInicio:"09:00", horaFin:"11:00", modalidad:"Virtual", lugar:"Microsoft Teams", enlace:"https://teams.microsoft.com/l/meetup-join/demo", responsable:"Carolina Restrepo", cupos:"5" }], cierre:{ resultado:"satisfactorio", comentario:"El evento cumplió el objetivo. Se reforzaron prácticas de seguridad digital y se resolvieron inquietudes sobre phishing, contraseñas y manejo de información.", asistentesCargados:true, registradoPor:"carolina", registradoAt:"2026-08-21T18:00:00Z" }, model:{ obligatorio:true, requiereInscripcion:false, requiereCupos:true, cuposTotales:5, modalidad:"Virtual", lugar:"Microsoft Teams", horaInicio:"09:00", horaFin:"11:00", invitadosIds:["daniel","laura","alejandro","sandra","mario","juliana"], invitadosCorreos:["daniel.marin@sistecredito.com","laura.roldan@sistecredito.com","alejandro.gomez@sistecredito.com","sandra.roldan@sistecredito.com","mario.franco@sistecredito.com","juliana.gonzalez@sistecredito.com"], objetivo:"Reforzar prácticas de seguridad digital.", descripcion:"Charla práctica sobre prevención de phishing, gestión segura de contraseñas y protección de la información corporativa." } }),
      ev("EVT-2026-0187", "Feria de servicios internos", "For+ / Formación", "otras", "cancelado", false, { fecha:"2026-08-26", model:{ obligatorio:false, objetivo:"Dar a conocer servicios internos.", descripcion:"Ejemplo cancelado por decisión del área promotora." }, traza:[{ actor:"carolina", ts:"2026-07-28T10:00:00Z", from:"aprobado", to:"cancelado", comentario:"Cancelado por cambio de alcance." }] }),
      ev("EVT-2026-0188", "Actualización obligatoria de plataforma", "For+ / Formación", "corporativa", "cupos_asignados", false, { fecha:"2026-08-29", periodo:"Agosto 2026", publicoObjetivo:5, sesiones:[{ nombre:"Actualización obligatoria de plataforma", fecha:"2026-08-29", ini:"14:00", fin:"16:00", horaInicio:"14:00", horaFin:"16:00", modalidad:"Virtual", lugar:"Microsoft Teams", responsable:"Carolina Restrepo" }], model:{ obligatorio:true, requiereInscripcion:false, requiereAprobacionInvitados:true, objetivo:"Actualizar conocimientos operativos sobre la plataforma.", descripcion:"Evento sin inscripción. Las personas fueron seleccionadas desde el inicio y agrupadas para solicitar aprobación a sus líderes después de la aprobación de For+.", modalidad:"Virtual", lugar:"Microsoft Teams", horaInicio:"14:00", horaFin:"16:00", invitadosIds:["valeria","daniel","laura","sandra","mario"], invitadosCorreos:["valeria.torres@sistecredito.com","daniel.marin@sistecredito.com","laura.roldan@sistecredito.com","sandra.roldan@sistecredito.com","mario.franco@sistecredito.com"], personasAprobacionCorreos:["valeria.torres@sistecredito.com","daniel.marin@sistecredito.com","laura.roldan@sistecredito.com","sandra.roldan@sistecredito.com","mario.franco@sistecredito.com"], gruposAprobacionInvitados:[{ id:"GRP-PERM-TEC", nombre:"Tecnología y For+", correosAprobadores:["carolina.restrepo@sistecredito.com","alejandro.gomez@sistecredito.com"], correoAprobador:"carolina.restrepo@sistecredito.com", instrucciones:"Validar disponibilidad y cobertura antes de autorizar la participación.", personasCorreos:["valeria.torres@sistecredito.com","daniel.marin@sistecredito.com"] },{ id:"GRP-PERM-OPE", nombre:"Operaciones y Riesgos", correosAprobadores:["alejandro.gomez@sistecredito.com","laura.roldan@sistecredito.com"], correoAprobador:"alejandro.gomez@sistecredito.com", instrucciones:"Validar la operación y los posibles cruces de agenda.", personasCorreos:["laura.roldan@sistecredito.com","sandra.roldan@sistecredito.com","mario.franco@sistecredito.com"] }] } }),
    ],
    accessRequests: [
      ar("SOL-2026-0007", "Daniel Marín", "Agilismo (Vía Jay)", ["crear", "inscritos"], "aprobada", "Mario Franco", "2026-06-18", "2026-12-31"),
      ar("SOL-2026-0011", "Daniel Marín", "Comunidad Nexus / Makers", ["crear", "inscritos", "analitica"], "revision", "Laura Roldán", "2026-07-14", "Indefinida"),
      ar("SOL-2026-0014", "Daniel Marín", "Bienestar", ["crear", "asistencia"], "devuelta", "Jeison Monsalve", "2026-07-16", "2026-10-31", "Devuelta: especifica el responsable que respalda y ajusta la vigencia."),
      ar("SOL-2026-0003", "Daniel Marín", "SST", ["crear", "inscritos", "cupos"], "vencida", "Pamela Brand", "2026-05-02", "2026-06-30"),
    ],
    enrollments: [
      { id:"INS-EXEC-DANIEL", eventId:"EVT-2026-EXEC-001", userId:"daniel", sessionIds:[], createdAt:"2026-08-01T09:00:00Z", fechaInscripcion:"2026-08-01T09:00:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:17, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-EXEC-ALEJANDRO", eventId:"EVT-2026-EXEC-001", userId:"alejandro", sessionIds:[], createdAt:"2026-08-01T09:05:00Z", fechaInscripcion:"2026-08-01T09:05:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:12, capacidadProyectada:21, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-EXEC-LAURA", eventId:"EVT-2026-EXEC-001", userId:"laura", sessionIds:[], createdAt:"2026-08-01T09:10:00Z", fechaInscripcion:"2026-08-01T09:10:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:10, capacidadProyectada:19, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-EXEC-SANDRA", eventId:"EVT-2026-EXEC-001", userId:"sandra", sessionIds:[], createdAt:"2026-08-01T09:15:00Z", fechaInscripcion:"2026-08-01T09:15:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:10, capacidadProyectada:19, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      ...Array.from({ length: 12 }, (_, monthIndex): Enrollment[] => {
        const month = String(monthIndex + 1).padStart(2, '0')
        return [
          { id:`INS-CONF-DANIEL-${month}`, eventId:`EVT-2026-CONF-${month}`, userId:"daniel", sessionIds:[], createdAt:`2026-${month}-01T09:00:00Z`, fechaInscripcion:`2026-${month}-01T09:00:00Z`, estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
          { id:`INS-CONF-ALEJANDRO-${month}`, eventId:`EVT-2026-CONF-${month}`, userId:"alejandro", sessionIds:[], createdAt:`2026-${month}-01T09:05:00Z`, fechaInscripcion:`2026-${month}-01T09:05:00Z`, estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:12, capacidadProyectada:14, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" }
        ]
      }).flat(),
      { id:"INS-DEMO-1", eventId:"EVT-2026-0142", userId:"daniel", sessionIds:[], createdAt:"2026-07-20T10:00:00Z", fechaInscripcion:"2026-07-20T10:00:00Z", estadoInscripcion:"inscrito", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"sin_asignar", liderNotificado:true, fechaNotificacionLider:"2026-07-20T10:00:00Z", estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-2", eventId:"EVT-2026-0142", userId:"laura", sessionIds:[], createdAt:"2026-07-20T10:05:00Z", fechaInscripcion:"2026-07-20T10:05:00Z", estadoInscripcion:"inscrito", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:16, capacidadProyectada:18, cruceDetectado:false, approvalState:"pendiente", estadoCupo:"sin_asignar", liderNotificado:true, fechaNotificacionLider:"2026-07-20T10:05:00Z", estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-3", eventId:"EVT-2026-0173", userId:"daniel", sessionIds:[], createdAt:"2026-07-19T09:00:00Z", fechaInscripcion:"2026-07-19T09:00:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, fechaNotificacionLider:"2026-07-19T09:00:00Z", estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-4", eventId:"EVT-2026-0173", userId:"laura", sessionIds:[], createdAt:"2026-07-19T09:10:00Z", fechaInscripcion:"2026-07-19T09:10:00Z", estadoInscripcion:"rechazado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:16, capacidadProyectada:18, cruceDetectado:true, eventoCruceNombre:"Taller crítico de riesgos", approvalState:"rechazada", estadoCupo:"rechazado", motivoRechazo:"Cruce con actividad prioritaria", liderNotificado:true, fechaNotificacionLider:"2026-07-19T09:10:00Z", estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-5", eventId:"EVT-2026-0142", userId:"sandra", sessionIds:[], createdAt:"2026-07-20T10:15:00Z", fechaInscripcion:"2026-07-20T10:15:00Z", estadoInscripcion:"inscrito", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:11, capacidadProyectada:13, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-6", eventId:"EVT-2026-0142", userId:"mario", sessionIds:[], createdAt:"2026-07-20T10:20:00Z", fechaInscripcion:"2026-07-20T10:20:00Z", estadoInscripcion:"inscrito", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:14, capacidadProyectada:16, cruceDetectado:false, approvalState:"pendiente", estadoCupo:"pendiente", motivoRechazo:"El líder propone una nueva fecha por cierre operativo.", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-7", eventId:"EVT-2026-0142", userId:"juliana", sessionIds:[], createdAt:"2026-07-20T10:25:00Z", fechaInscripcion:"2026-07-20T10:25:00Z", estadoInscripcion:"inscrito", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:9, capacidadProyectada:11, cruceDetectado:false, approvalState:"pendiente", estadoCupo:"sin_asignar", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-8", eventId:"EVT-2026-0139", userId:"daniel", sessionIds:[], createdAt:"2026-07-05T09:00:00Z", fechaInscripcion:"2026-07-05T09:00:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-9", eventId:"EVT-2026-0139", userId:"laura", sessionIds:[], createdAt:"2026-07-05T09:05:00Z", fechaInscripcion:"2026-07-05T09:05:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:12, capacidadProyectada:14, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-DEMO-10", eventId:"EVT-2026-0139", userId:"sandra", sessionIds:[], createdAt:"2026-07-05T09:10:00Z", fechaInscripcion:"2026-07-05T09:10:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:10, capacidadProyectada:12, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-FIN-1", eventId:"EVT-2026-0186", userId:"daniel", sessionIds:[], createdAt:"2026-08-10T08:00:00Z", fechaInscripcion:"2026-08-10T08:00:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"asistio" },
      { id:"INS-FIN-2", eventId:"EVT-2026-0186", userId:"laura", sessionIds:[], createdAt:"2026-08-10T08:05:00Z", fechaInscripcion:"2026-08-10T08:05:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:12, capacidadProyectada:14, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"asistio" },
      { id:"INS-FIN-3", eventId:"EVT-2026-0186", userId:"alejandro", sessionIds:[], createdAt:"2026-08-10T08:10:00Z", fechaInscripcion:"2026-08-10T08:10:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:18, capacidadProyectada:20, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"asistio" },
      { id:"INS-FIN-4", eventId:"EVT-2026-0186", userId:"sandra", sessionIds:[], createdAt:"2026-08-10T08:15:00Z", fechaInscripcion:"2026-08-10T08:15:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:10, capacidadProyectada:12, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"asistio" },
      { id:"INS-FIN-5", eventId:"EVT-2026-0186", userId:"mario", sessionIds:[], createdAt:"2026-08-10T08:20:00Z", fechaInscripcion:"2026-08-10T08:20:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:14, capacidadProyectada:16, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"no_asistio" },
      { id:"INS-FIN-6", eventId:"EVT-2026-0186", userId:"juliana", sessionIds:[], createdAt:"2026-08-10T08:25:00Z", fechaInscripcion:"2026-08-10T08:25:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:9, capacidadProyectada:11, cruceDetectado:false, approvalState:"no_requiere", estadoCupo:"aprobado", liderNotificado:false, estadoCitacion:"enviada", estadoAsistencia:"asistio" },
      { id:"INS-PERM-0", eventId:"EVT-2026-0188", userId:"valeria", sessionIds:[], createdAt:"2026-07-25T07:55:00Z", fechaInscripcion:"2026-07-25T07:55:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:6, capacidadProyectada:8, cruceDetectado:false, approvalState:"pendiente", estadoCupo:"pendiente", liderNotificado:true, fechaNotificacionLider:"2026-07-26T09:00:00Z", estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-PERM-1", eventId:"EVT-2026-0188", userId:"daniel", sessionIds:[], createdAt:"2026-07-25T08:00:00Z", fechaInscripcion:"2026-07-25T08:00:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:8, capacidadProyectada:10, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-PERM-2", eventId:"EVT-2026-0188", userId:"laura", sessionIds:[], createdAt:"2026-07-25T08:05:00Z", fechaInscripcion:"2026-07-25T08:05:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:14, capacidadProyectada:16, cruceDetectado:true, eventoCruceNombre:"Reinducción SG-SST", approvalState:"pendiente", estadoCupo:"pendiente", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-PERM-3", eventId:"EVT-2026-0188", userId:"sandra", sessionIds:[], createdAt:"2026-07-25T08:10:00Z", fechaInscripcion:"2026-07-25T08:10:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:10, capacidadProyectada:12, cruceDetectado:false, approvalState:"aprobada", estadoCupo:"aprobado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
      { id:"INS-PERM-4", eventId:"EVT-2026-0188", userId:"mario", sessionIds:[], createdAt:"2026-07-25T08:15:00Z", fechaInscripcion:"2026-07-25T08:15:00Z", estadoInscripcion:"confirmado", confirmaDisponibilidad:true, aceptaPoliticaCancelacion:true, aceptaNoGarantiaCupo:true, capacidadAntes:18, capacidadProyectada:20, cruceDetectado:false, approvalState:"rechazada", estadoCupo:"rechazado", liderNotificado:true, estadoCitacion:"pendiente", estadoAsistencia:"pendiente" },
    ],
    approvals: [
      { id:"APR-PERM-0", eventId:"EVT-2026-0188", enrollmentIds:["INS-PERM-0"], userIds:["valeria"], approverType:"aprobador_especifico", approvers:["carolina.restrepo@sistecredito.com"], correosAprobadores:["carolina.restrepo@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-20", instrucciones:"Validar disponibilidad y cobertura antes de autorizar la participación.", observacionObligatoriaAprobar:false, recordatorios:true, numeroRecordatorios:1, escalado:false, comportamientoAlVencer:"escalar", estado:"pendiente", respuestas:[], createdBy:"carolina", createdAt:"2026-07-25T08:30:00Z" },
      { id:"APR-PERM-1", eventId:"EVT-2026-0188", enrollmentIds:["INS-PERM-1","INS-PERM-3"], userIds:["daniel","sandra"], approverType:"aprobador_especifico", approvers:["alejandro.gomez@sistecredito.com"], correosAprobadores:["alejandro.gomez@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-20", instrucciones:"Grupo Operaciones y Contact Center", observacionObligatoriaAprobar:false, recordatorios:true, numeroRecordatorios:0, escalado:false, comportamientoAlVencer:"escalar", estado:"aprobada", respuestas:[{approver:"alejandro.gomez@sistecredito.com",decision:"aprobada",ts:"2026-07-26T10:00:00Z",observacion:"Aprobado para ambas personas."}], createdBy:"carolina", createdAt:"2026-07-25T09:00:00Z" },
      { id:"APR-PERM-2", eventId:"EVT-2026-0188", enrollmentIds:["INS-PERM-2"], userIds:["laura"], approverType:"aprobador_especifico", approvers:["lider.riesgos@sistecredito.com"], correosAprobadores:["lider.riesgos@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-20", instrucciones:"Grupo Riesgos de Crédito", observacionObligatoriaAprobar:false, recordatorios:true, numeroRecordatorios:1, escalado:false, comportamientoAlVencer:"escalar", estado:"pendiente", respuestas:[], createdBy:"carolina", createdAt:"2026-07-25T09:05:00Z" },
      { id:"APR-PERM-3", eventId:"EVT-2026-0188", enrollmentIds:["INS-PERM-4"], userIds:["mario"], approverType:"aprobador_especifico", approvers:["lider.riesgos@sistecredito.com"], correosAprobadores:["lider.riesgos@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-20", instrucciones:"Grupo Especialistas de Riesgos", observacionObligatoriaAprobar:false, recordatorios:false, numeroRecordatorios:0, escalado:false, comportamientoAlVencer:"mantener_pendiente", estado:"rechazada", respuestas:[{approver:"lider.riesgos@sistecredito.com",decision:"rechazada",ts:"2026-07-26T11:00:00Z",observacion:"No hay cobertura operativa en esa fecha."}], createdBy:"carolina", createdAt:"2026-07-25T09:10:00Z" },
      { id:"APR-DEMO-1", eventId:"EVT-2026-0142", enrollmentIds:["INS-DEMO-2"], userIds:["laura"], approverType:"aprobador_especifico", approvers:["alejandro.gomez@sistecredito.com"], correosAprobadores:["alejandro.gomez@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-01", instrucciones:"Validar capacidad y disponibilidad.", observacionObligatoriaAprobar:false, recordatorios:true, frecuenciaRecordatorio:"Diario", maxRecordatorios:3, numeroRecordatorios:0, escalado:false, comportamientoAlVencer:"escalar", estado:"pendiente", respuestas:[], createdBy:"carolina", createdAt:"2026-07-20T11:00:00Z" },
      { id:"APR-DEMO-2", eventId:"EVT-2026-0142", enrollmentIds:["INS-DEMO-5"], userIds:["sandra"], approverType:"aprobador_especifico", approvers:["alejandro.gomez@sistecredito.com"], correosAprobadores:["alejandro.gomez@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-01", instrucciones:"Validar capacidad.", observacionObligatoriaAprobar:false, recordatorios:false, numeroRecordatorios:0, escalado:false, comportamientoAlVencer:"mantener_pendiente", estado:"aprobada", respuestas:[{approver:"alejandro.gomez@sistecredito.com",decision:"aprobada",ts:"2026-07-21T10:00:00Z",observacion:"Aprobado; la operación tiene cobertura."}], createdBy:"carolina", createdAt:"2026-07-20T11:05:00Z", fechaRespuesta:"2026-07-21T10:00:00Z" },
      { id:"APR-DEMO-3", eventId:"EVT-2026-0142", enrollmentIds:["INS-DEMO-6"], userIds:["mario"], approverType:"aprobador_especifico", approvers:["alejandro.gomez@sistecredito.com"], correosAprobadores:["alejandro.gomez@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-01", instrucciones:"Validar capacidad.", observacionObligatoriaAprobar:false, recordatorios:false, numeroRecordatorios:0, escalado:false, comportamientoAlVencer:"mantener_pendiente", estado:"pendiente", respuestas:[{approver:"alejandro.gomez@sistecredito.com",decision:"reprogramada",ts:"2026-07-21T10:10:00Z",observacion:"No es posible en la fecha actual; propongo moverlo para garantizar cobertura operativa.",nuevaFecha:"2026-08-27",nuevaHora:"15:00"}], createdBy:"carolina", createdAt:"2026-07-20T11:10:00Z" },
      { id:"APR-DEMO-4", eventId:"EVT-2026-0142", enrollmentIds:["INS-DEMO-7"], userIds:["juliana"], approverType:"aprobador_especifico", approvers:["alejandro.gomez@sistecredito.com"], correosAprobadores:["alejandro.gomez@sistecredito.com"], regla:"todos", fechaLimite:"2026-08-01", instrucciones:"Validar capacidad.", observacionObligatoriaAprobar:false, recordatorios:true, numeroRecordatorios:1, escalado:false, comportamientoAlVencer:"escalar", estado:"pendiente", respuestas:[], createdBy:"carolina", createdAt:"2026-07-20T11:15:00Z" }
    ],
    citations: [],
    attendance: [
      { id:"ATT-FIN-1", eventId:"EVT-2026-0186", sessionId:"principal", userId:"daniel", estado:"asistio", minutosAsistidos:120, fuente:"manual", fechaRegistro:"2026-08-21T17:10:00Z", registradoPor:"carolina" },
      { id:"ATT-FIN-2", eventId:"EVT-2026-0186", sessionId:"principal", userId:"laura", estado:"asistio", minutosAsistidos:115, fuente:"manual", fechaRegistro:"2026-08-21T17:11:00Z", registradoPor:"carolina" },
      { id:"ATT-FIN-3", eventId:"EVT-2026-0186", sessionId:"principal", userId:"alejandro", estado:"asistio", minutosAsistidos:120, fuente:"teams", fechaRegistro:"2026-08-21T17:12:00Z", registradoPor:"carolina" },
      { id:"ATT-FIN-4", eventId:"EVT-2026-0186", sessionId:"principal", userId:"sandra", estado:"asistio", minutosAsistidos:105, fuente:"excel", fechaRegistro:"2026-08-21T17:13:00Z", registradoPor:"carolina" },
      { id:"ATT-FIN-5", eventId:"EVT-2026-0186", sessionId:"principal", userId:"mario", estado:"no_asistio", minutosAsistidos:0, justificacion:"Novedad operativa", fuente:"manual", fechaRegistro:"2026-08-21T17:14:00Z", registradoPor:"carolina" },
      { id:"ATT-FIN-6", eventId:"EVT-2026-0186", sessionId:"principal", userId:"juliana", estado:"asistio", minutosAsistidos:110, fuente:"teams", fechaRegistro:"2026-08-21T17:15:00Z", registradoPor:"carolina" }
    ],
    tacticalValidations: [],
    publications: [],
    capacityStandards: [{ id: "STD-1", nombre: "Estándar corporativo", horasAnuales: 240, horasMensuales: 20, poblacionAplicable: "Todos", umbralSaludable: 60, umbralPreventivo: 80, umbralAltaSaturacion: 100, umbralSobreCapacidad: 101, vigenciaInicio: "2026-01-01" }],
    promoterAreaCapacities: [
      { id: "CAP-AREA-1", area: "Cumplimiento", ano: 2026, horasProyectadasAnuales: 120, createdByArea: true, updatedBy: "forplus", updatedAt: "2026-08-04T12:00:00Z" },
      { id: "CAP-AREA-2", area: "Seguridad de la Información", ano: 2026, horasProyectadasAnuales: 96, createdByArea: true, updatedBy: "forplus", updatedAt: "2026-08-04T12:00:00Z" },
      { id: "CAP-AREA-3", area: "For+ / Formación", ano: 2026, horasProyectadasAnuales: 180, createdByArea: true, updatedBy: "forplus", updatedAt: "2026-08-04T12:00:00Z" }
    ],
    capacityPolicies: [{ ano: 2026, horasAnualesPorColaborador: 240, updatedBy: "forplus", updatedAt: "2026-08-04T12:00:00Z" }],
    periodConfigurations: PERIODOS.map((nombre, i) => ({ id: `PER-${i+1}`, nombre, mes: 7+i, ano: 2026, fechaLimiteRegistro: `2026-${String(6+i).padStart(2,"0")}-30`, fechaRevisionForPlus: `2026-${String(7+i).padStart(2,"0")}-02`, fechaPublicacion: `2026-${String(7+i).padStart(2,"0")}-05`, fechaAperturaInscripcion: `2026-${String(7+i).padStart(2,"0")}-05`, fechaCierreInscripcion: `2026-${String(7+i).padStart(2,"0")}-15`, fechaLimiteCupos: `2026-${String(7+i).padStart(2,"0")}-18`, fechaLimiteCitacion: `2026-${String(7+i).padStart(2,"0")}-20`, fechaLimiteCierre: `2026-${String(8+i).padStart(2,"0")}-05`, estado: i < 2 ? "activo" : "borrador" })),
    notifications: [
      { esPlantilla:true, processOrder:1, processLabel:"Solicitud de acceso", ...no("evento_recibido", Role.ForPlus, "📥 Nueva solicitud de acceso", "Daniel Marín solicitó acceso a la comunidad Agilismo (Vía Jay).", true, false, "SOL-2026-0007"), destinatarioCorreo:"forplus@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"📥 Nueva solicitud de acceso · Agilismo (Vía Jay)", activador:"Un colaborador completa el formulario y envía la solicitud de acceso.", preheader:"Revisa comunidad, permisos solicitados y vigencia propuesta.", cuerpo:`Hola equipo For+ 👋

Tienen una nueva solicitud de acceso para la comunidad Agilismo (Vía Jay).

👤 Solicitante: Daniel Marín
🧩 Permisos solicitados: Crear e inscritos
📅 Vigencia solicitada: hasta el 31 de diciembre de 2026

Cuando puedan, entren a la aplicación para revisar la solicitud y registrar la decisión.`, ctaLabel:"Revisar solicitud" },
      { esPlantilla:true, processOrder:2, processLabel:"Resultado solicitud de acceso", ...no("informativa", Role.Colaborador, "✅ Solicitud de acceso aprobada", "Tu solicitud fue aprobada y ya cuentas con acceso como área promotora.", false, false, "SOL-2026-0007"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"For+", asunto:"✅ Tu solicitud de acceso fue aprobada", activador:"For+ aprueba la solicitud y define el rol o permisos finales.", preheader:"Ya puedes ingresar al aplicativo con el acceso aprobado.", cuerpo:`Hola Daniel 👋

¡Buenas noticias! ✅

Tu solicitud de acceso para la comunidad Agilismo (Vía Jay) fue aprobada. A partir de este momento ya puedes ingresar al aplicativo y usar el rol habilitado para gestionar tus eventos.

Si notas alguna novedad con el acceso, por favor avísanos y con gusto te ayudamos.`, ctaLabel:"Ver solicitud" },
      { esPlantilla:true, processOrder:3, processLabel:"Creación del evento", ...no("evento_recibido", Role.ForPlus, "📝 Evento pendiente de revisión", "El área SST envió Reinducción SG-SST para revisión.", true, false, "EVT-2026-0148"), remitente:"Gestión de Capacidad Organizacional", asunto:"📝 Nuevo evento para revisión · Reinducción SG-SST", activador:"El área promotora crea el evento y lo envía a revisión de For+.", preheader:"Revisa objetivo, fecha, público, cupos y pieza del evento.", cuerpo:`Hola equipo For+ 👋

El área SST envió el evento Reinducción SG-SST para revisión.

📅 Fecha propuesta: 10 de agosto de 2026
👥 Público objetivo: colaboradores del área
🧾 Acción esperada: revisar la información y registrar la decisión del comité

Cuando puedan, entren al aplicativo para continuar con el flujo.`, ctaLabel:"Revisar evento" },
      { esPlantilla:true, processOrder:4, processLabel:"Decisión del evento", ...no("informativa", Role.AreaPromotora, "🎉 Evento aprobado", "El evento fue aprobado y quedó habilitado para continuar con el flujo.", false, false, "EVT-2026-0155"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"For+ / Comité", asunto:"🎉 Evento aprobado · Diplomado en Liderazgo", activador:"For+ revisa el evento y registra una aprobación.", preheader:"Consulta el periodo asignado y continúa con la operación del evento.", cuerpo:`Hola Carolina 👋

Te contamos que el evento Diplomado en Liderazgo fue aprobado ✅

📅 Periodo asignado: Agosto 2026
🚀 Siguiente paso: continuar con inscripciones, cupos y gestión operativa según corresponda

Ya puedes ingresar al aplicativo para seguir con el proceso.`, ctaLabel:"Abrir evento" },
      { esPlantilla:true, processOrder:5, processLabel:"Ajustes al evento", ...no("informativa", Role.AreaPromotora, "🛠️ Evento devuelto para ajustes", "For+ solicitó ajustes antes de continuar con la aprobación.", true, false, "EVT-2026-0150"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"For+ / Comité", asunto:"🛠️ Ajustes requeridos en tu evento", activador:"For+ devuelve el evento durante la revisión y deja observaciones.", preheader:"Revisa las observaciones, ajusta la información y vuelve a enviarlo.", cuerpo:`Hola Carolina 👋

Revisamos tu evento y por ahora quedó devuelto para ajustes 🛠️

Por favor entra al aplicativo, revisa las observaciones registradas por For+ y actualiza la información solicitada. Cuando lo tengas listo, podrás reenviarlo para continuar con la revisión.`, ctaLabel:"Ver observaciones" },
      { esPlantilla:true, processOrder:6, processLabel:"Rechazo del evento", ...no("informativa", Role.AreaPromotora, "❌ Evento rechazado", "El evento no continuará en este periodo.", false, false, "EVT-2026-0160"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"For+ / Comité", asunto:"❌ Decisión del comité · Evento rechazado", activador:"For+ registra rechazo sobre el evento.", preheader:"Consulta el motivo del rechazo y las observaciones del comité.", cuerpo:`Hola Carolina 👋

Te informamos que el evento fue rechazado ❌

En el aplicativo encontrarás el motivo y las observaciones dejadas por el comité para que tengas trazabilidad de la decisión.`, ctaLabel:"Consultar decisión" },
      { esPlantilla:true, processOrder:7, processLabel:"Inscripción del colaborador", ...no("informativa", Role.Colaborador, "📨 Inscripción registrada", "Tu inscripción al evento Café con los que saben fue registrada.", false, false, "EVT-2026-0142"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"For+", asunto:"📨 Inscripción registrada · Café con los que saben", activador:"El colaborador selecciona Inscribirme y confirma el formulario.", preheader:"Tu inscripción quedó registrada; el cupo se confirmará más adelante.", cuerpo:`Hola Daniel 👋

Recibimos tu inscripción al evento Café con los que saben 📨

📅 Fecha: 6 de agosto de 2026
🕘 Hora: 9:00 a. m. a 11:00 a. m.

Por ahora tu inscripción quedó registrada, pero el cupo todavía no está confirmado. Cuando el área promotora realice la gestión de cupos, recibirás una nueva comunicación con el resultado.`, ctaLabel:"Ver mi inscripción" },
      { esPlantilla:true, processOrder:8, processLabel:"Aviso al líder", ...no("informativa", Role.Lider, "👀 Tu talento se inscribió a un evento", "Daniel Marín se inscribió a Café con los que saben · 6 ago 2026 · 9:00 a. m. a 11:00 a. m.", false, false, "EVT-2026-0142"), destinatarioCorreo:"alejandro.gomez@sistecredito.com", remitente:"For+", asunto:"👀 Daniel se inscribió a un evento", activador:"Un colaborador del equipo se inscribe a un evento.", preheader:"Te informamos la inscripción de tu talento y el estado de confirmación del cupo.", cuerpo:`Hola Alejandro 👋

Queremos informarte que Daniel Marín se inscribió al evento Café con los que saben.

📅 Fecha planeada: 6 de agosto de 2026
🕘 Horario: 9:00 a. m. a 11:00 a. m.

Como este evento se maneja con cupos, la confirmación de asistencia se enviará más adelante, una vez el área promotora realice la validación y asignación de cupos.

Si después se confirma su participación y llegas a tener alguna novedad, por favor revísala con el talento y hazla llegar al área promotora.`, ctaLabel:"Ver detalle" },
      { esPlantilla:true, processOrder:9, processLabel:"Aprobación del líder", ...no("aprobacion", Role.Lider, "🟠 Aprobación formal requerida", "Laura Roldán requiere tu aprobación para asistir a Café con los que saben.", true, false, "APR-DEMO-1"), destinatarioCorreo:"alejandro.gomez@sistecredito.com", remitente:"Área promotora For+", asunto:"🟠 Acción requerida · Aprueba una participación", activador:"El área promotora selecciona inscritos y solicita aprobación formal al líder.", preheader:"Ingresa al botón de Aprobaciones y registra tu decisión en la app.", cuerpo:`Hola Alejandro 👋

El área promotora solicita tu aprobación para la participación de Laura Roldán en el evento Café con los que saben.

📅 Fecha: 6 de agosto de 2026
🕘 Hora: 9:00 a. m. a 11:00 a. m.

Por favor ingresa al aplicativo, entra al botón de Aprobaciones y registra tu decisión:

✅ Aprueba si estás de acuerdo con la participación.
❌ Rechaza si la fecha u horario genera inconvenientes con sus compromisos laborales.
📝 También puedes dejar observaciones si necesitas que el área promotora tenga algún contexto adicional.`, ctaLabel:"Responder aprobación" },
      { esPlantilla:true, processOrder:10, processLabel:"Resultado de la aprobación", ...no("informativa", Role.AreaPromotora, "📣 Resultado de aprobación recibido", "La solicitud de aprobación APR-DEMO-1 ya tiene respuesta del líder.", false, false, "APR-DEMO-1"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"📣 Ya recibiste una respuesta de aprobación", activador:"El líder responde la aprobación desde la app.", preheader:"Consulta la decisión y continúa con la gestión del cupo.", cuerpo:`Hola Carolina 👋

Ya recibiste una respuesta del líder sobre la solicitud de aprobación APR-DEMO-1 📣

Ingresa al aplicativo para revisar la decisión registrada, la observación asociada y continuar con la definición del cupo del talento.`, ctaLabel:"Ver respuesta" },
      { esPlantilla:true, processOrder:11, processLabel:"Cierre de inscripciones", ...no("informativa", Role.AreaPromotora, "🔒 Inscripciones cerradas", "La ventana de inscripción finalizó y ya puedes gestionar participantes.", true, false, "EVT-2026-0173"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"🔒 Inscripciones cerradas · Gestiona participantes", activador:"Llega la fecha de cierre o el área promotora cierra manualmente las inscripciones.", preheader:"Revisa inscritos, aprobaciones, lista de espera y asignación de cupos.", cuerpo:`Hola Carolina 👋

La ventana de inscripciones del evento ya se cerró 🔒

Este es el momento de revisar participantes, validar aprobaciones, gestionar lista de espera y definir los cupos finales.`, ctaLabel:"Gestionar participantes" },
      { esPlantilla:true, processOrder:12, processLabel:"Resultado del cupo", ...no("informativa", Role.Colaborador, "✅ Cupo aprobado", "Tu participación en el evento fue confirmada.", false, false, "EVT-2026-0142"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"✅ Cupo confirmado · Café con los que saben", activador:"El área promotora aprueba el cupo del colaborador.", preheader:"Tu cupo quedó confirmado; revisa la información del evento.", cuerpo:`Hola Daniel 👋

¡Qué buena noticia! ✅

Tu cupo para el evento Café con los que saben fue aprobado. Ya puedes contar con tu participación en este espacio.

Te recomendamos revisar en la aplicación la fecha, hora y demás detalles del evento.`, ctaLabel:"Ver evento" },
      { esPlantilla:true, processOrder:13, processLabel:"Resultado del cupo", ...no("informativa", Role.Colaborador, "❌ Cupo no asignado", "No fue posible asignarte un cupo para este evento.", false, false, "EVT-2026-0142"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"❌ Resultado de tu solicitud de cupo", activador:"El área promotora rechaza el cupo de la persona inscrita.", preheader:"Consulta el detalle y la observación registrada.", cuerpo:`Hola Daniel 👋

En esta oportunidad no fue posible asignarte un cupo para el evento ❌

Si el área promotora dejó una observación, podrás consultarla directamente en la aplicación.`, ctaLabel:"Ver mi inscripción" },
      { esPlantilla:true, processOrder:14, processLabel:"Lista de espera", ...no("informativa", Role.Colaborador, "⏳ Inscripción en lista de espera", "Tu inscripción quedó en lista de espera.", false, false, "EVT-2026-0142"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"⏳ Quedaste en lista de espera", activador:"No hay cupos disponibles al momento de definir participantes.", preheader:"Te avisaremos si se libera un cupo.", cuerpo:`Hola Daniel 👋

Por ahora tu inscripción quedó en lista de espera ⏳

Si más adelante se libera un cupo, te enviaremos una nueva comunicación con la confirmación.`, ctaLabel:"Ver estado" },
      { esPlantilla:true, processOrder:15, processLabel:"Confirmación al líder", ...no("informativa", Role.Lider, "✅ Participación confirmada de tu talento", "Daniel Marín ya tiene confirmado su cupo para Café con los que saben.", false, false, "EVT-2026-0142"), destinatarioCorreo:"alejandro.gomez@sistecredito.com", remitente:"For+", asunto:"✅ Se confirmó la participación de Daniel", activador:"El área promotora aprueba el cupo del talento y se confirma su participación.", preheader:"Te compartimos la confirmación final del cupo del talento.", cuerpo:`Hola Alejandro 👋

Te informamos que Daniel Marín ya tiene confirmada su participación en el evento Café con los que saben ✅

📅 Fecha: 6 de agosto de 2026
🕘 Hora: 9:00 a. m. a 11:00 a. m.

Si identificas alguna novedad, por favor revísala con el talento y hazla llegar oportunamente al área promotora.`, ctaLabel:"Ver evento" },
      { esPlantilla:true, processOrder:17, processLabel:"Recordatorio", ...no("recordatorio", Role.Colaborador, "⏰ Recordatorio de evento", "Tu evento inicia próximamente.", false, false, "EVT-2026-0173"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"⏰ Recordatorio · Tu evento se acerca", activador:"Se alcanza la anticipación configurada para el recordatorio.", preheader:"Revisa fecha, hora y lugar antes del evento.", cuerpo:`Hola Daniel 👋

Te recordamos que tu evento se acerca ⏰

Por favor valida la fecha, la hora y el lugar o enlace de conexión para que tengas todo listo.`, ctaLabel:"Ver evento" },
      { esPlantilla:true, processOrder:18, processLabel:"Asistencia", ...no("informativa", Role.Colaborador, "🙌 Asistencia registrada", "Tu asistencia fue registrada correctamente.", false, false, "EVT-2026-0128"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"🙌 Asistencia registrada · Encuentro de cultura", activador:"El área promotora registra la asistencia del colaborador.", preheader:"Tu participación quedó registrada en el sistema.", cuerpo:`Hola Daniel 👋

Registramos tu asistencia al evento 🙌

Gracias por participar y ser parte de este espacio.`, ctaLabel:"Ver historial" },
      { esPlantilla:true, processOrder:19, processLabel:"Cierre del evento", ...no("informativa", Role.AreaPromotora, "🏁 Evento finalizado", "El cierre del evento fue registrado correctamente.", false, false, "EVT-2026-0128"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"🏁 Cierre registrado · Evento finalizado", activador:"El área promotora registra el cierre del evento.", preheader:"Consulta el resultado final y la trazabilidad del cierre.", cuerpo:`Hola Carolina 👋

El cierre del evento ya fue registrado correctamente 🏁

Puedes ingresar a la aplicación para consultar el resultado del cierre y la trazabilidad asociada.`, ctaLabel:"Consultar cierre" },
      { esPlantilla:true, processOrder:20, processLabel:"Cambio de programación", ...no("informativa", Role.Colaborador, "🔄 Evento reprogramado", "La fecha u hora del evento cambió.", true, false, "EVT-2026-0173"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"🔄 Cambio de fecha u horario", activador:"El área promotora reprograma el evento.", preheader:"Consulta la nueva programación y valida tu disponibilidad.", cuerpo:`Hola Daniel 👋

El evento fue reprogramado 🔄

Por favor revisa la nueva fecha y el nuevo horario en la aplicación para validar tu asistencia.`, ctaLabel:"Consultar nueva fecha" },
      { esPlantilla:true, processOrder:21, processLabel:"Cancelación", ...no("informativa", Role.Colaborador, "🚫 Evento cancelado", "El evento no se realizará.", false, false, "EVT-2026-0173"), destinatarioCorreo:"daniel.marin@sistecredito.com", remitente:"Área promotora", asunto:"🚫 Evento cancelado", activador:"El área promotora o For+ cancela el evento.", preheader:"Te compartimos la novedad y el motivo registrado.", cuerpo:`Hola Daniel 👋

Te contamos que el evento fue cancelado 🚫

En la aplicación podrás consultar el motivo registrado para que tengas claridad sobre la novedad.`, ctaLabel:"Ver detalle" },
      { esPlantilla:true, processOrder:22, processLabel:"Seguimiento de asistencia", ...no("recordatorio", Role.AreaPromotora, "⏰ Asistencia pendiente", "La fecha del evento ya pasó y falta cargar la asistencia.", true, false, "EVT-2026-0128"), destinatarioCorreo:"carolina.restrepo@sistecredito.com", remitente:"Gestión de Capacidad Organizacional", asunto:"⏰ Recordatorio · Carga de asistencia pendiente", activador:"La fecha del evento pasa y todavía no existe registro de asistencia.", preheader:"Carga la asistencia para continuar con el cierre del evento.", cuerpo:`Hola Carolina 👋

Te recordamos que el evento Encuentro de cultura ya se ejecutó y aún está pendiente cargar la asistencia ⏰

Cuando puedas, entra al aplicativo y completa este paso para poder avanzar con el cierre del evento.`, ctaLabel:"Cargar asistencia" },
    ],
    audit: [],
    periodosConfig: { "Julio 2026": true, "Agosto 2026": true, "Septiembre 2026": false, "Octubre 2026": false },
    grants: {
      "Daniel Marín": [
        {
          reqId: "SOL-2026-0007",
          comunidad: "Agilismo (Vía Jay)",
          permisos: ["crear", "inscritos"],
          vigencia: "2026-12-31",
          ts: "2026-06-18T15:00:00Z",
        },
      ],
    },
  }
}
