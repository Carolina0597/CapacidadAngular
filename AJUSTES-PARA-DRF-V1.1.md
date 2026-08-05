# Ajustes para incorporar al DRF GCO V1.1

## 1. Ubicación del módulo en PeopleOps

### Reemplazar RF-ACC-001

**RF-ACC-001.** Gestión de Capacidad Organizacional (GCO) se incorpora en PeopleOps como una opción funcional desplegable dentro del menú **Radar de competencias**, conservando la sesión corporativa, el layout y los componentes visuales de PeopleOps. Al desplegar Radar de competencias se presenta la opción **Gestión de capacidad organizacional** y, dentro de ella, únicamente las páginas y acciones autorizadas para el usuario según sus permisos efectivos.

**Criterio de aceptación:** GCO es accesible desde Radar de competencias; el menú interno cambia según permisos; cero opciones no autorizadas visibles o accesibles por URL.

### Agregar RN-27

**RN-27. Navegación por permisos.** GCO no utiliza un selector libre de rol. Un usuario puede acumular permisos funcionales, pero la navegación se construye con las opciones autorizadas para su cuenta. En ambientes de demostración podrá existir un mecanismo técnico para cambiar de usuario de prueba, el cual no hace parte de la solución productiva.

## 2. Exportaciones solamente en Excel

### Reemplazar RF-TRV-183

**RF-TRV-183.** Todas las descargas y exportaciones generadas por GCO se entregan exclusivamente en formato Excel. La exportación respeta los filtros, el alcance del rol y los permisos vigentes, e incluye la fecha de generación, el usuario que exportó y la base de cálculo cuando contenga indicadores. Las cargas de información podrán aceptar Excel o CSV cuando el requerimiento funcional lo indique, sin que ello habilite descargas en CSV.

**Criterio de aceptación:** El 100 % de los archivos descargados desde GCO tienen formato Excel; cero acciones de descarga generan CSV, TXT o PDF; toda exportación queda auditada.

## 3. Notificaciones y vistas previas de correo

### Agregar RF-NOT-178

**RF-NOT-178.** GCO puede mostrar vistas previas de las notificaciones de negocio que hacen parte del flujo funcional, con destinatario, asunto, cuerpo, variables resueltas, botón de acción y momento que activa el envío. La vista previa tiene fines informativos y no constituye evidencia de envío ni de entrega.

**Criterio de aceptación:** La interfaz diferencia inequívocamente una vista previa de una notificación enviada, entregada o fallida.

> Este requerimiento aplica únicamente a las notificaciones funcionales definidas en el alcance de GCO. No incorpora un módulo de citaciones, preparación de invitaciones ni envío de convocatorias de calendario.

## 4. Elementos expresamente fuera del alcance

### Agregar a la sección 5.2 — No incluye

**Citaciones e invitaciones de calendario.** GCO no prepara, genera, programa, envía ni administra citaciones o invitaciones de calendario. Tampoco construye listas para su envío ni registra estados operativos de citación. Cuando el proceso requiera información sobre la respuesta del calendario, esta deberá recibirse desde el mecanismo corporativo definido por arquitectura, sin convertir a GCO en gestor de citaciones.

**Encuestas.** GCO no crea, administra, envía ni integra encuestas de satisfacción, clima o percepción. No se contempla integración con Qualtrics ni con otro motor de encuestas dentro del alcance de esta versión.

## 5. Respuesta de calendario y asistencia

### Reemplazar RF-ASI-110

**RF-ASI-110.** Cuando esté disponible desde el mecanismo corporativo autorizado, GCO conserva la respuesta de calendario de cada participante con uno de los estados **Aceptada**, **Rechazada**, **Tentativa** o **Sin respuesta**, junto con la fecha de la última actualización. Esta respuesta expresa intención de participación y no equivale a asistencia ejecutada. GCO no genera ni administra la invitación que origina la respuesta.

**Criterio de aceptación:** Los cuatro estados están disponibles cuando exista información de origen; una respuesta Aceptada no genera minutos ni horas ejecutadas; GCO no ofrece acciones para crear o enviar citaciones.

### Agregar RF-ASI-125

**RF-ASI-125.** Las horas ejecutadas se generan únicamente a partir de los minutos reales registrados por persona y por sesión. La aceptación del calendario, la inscripción o la aprobación del líder no generan horas ejecutadas.

**Criterio de aceptación:** Cero horas ejecutadas sin minutos reales de permanencia.

### Reemplazar RF-ASI-111

**RF-ASI-111.** El Área Promotora puede agregar durante la ejecución a una persona diferente de los inscritos o invitados originales, seleccionándola desde el Directorio Activo. La persona queda registrada con fuente **Agregada durante la ejecución**, actor, fecha y estado **Pendiente de completar asistencia**. Antes del cierre deben registrarse sus minutos reales por sesión o marcarse como no asistente.

**Criterio de aceptación:** Fuente, actor y fecha presentes; cero asistentes agregados con horas ejecutadas automáticas; el cierre exige resolver su asistencia.

## 6. Aprobaciones múltiples

### Agregar RF-APR-100

**RF-APR-100.** Cuando una solicitud tenga varios aprobadores, las notificaciones se generan y se lanzan simultáneamente a todos los aprobadores seleccionados. No existe secuencia de aprobación, salvo que una versión futura la incorpore mediante una regla explícita.

**Criterio de aceptación:** Todos los aprobadores reciben la solicitud en el mismo acto de negocio; cero dependencias entre una respuesta y el envío al siguiente aprobador.

### Agregar RF-APR-101

**RF-APR-101.** El Área Promotora visualiza por solicitud el total de aprobadores y los contadores de aprobados, rechazados, reprogramación propuesta y pendientes, además del porcentaje de respuestas recibidas.

**Criterio de aceptación:** Los contadores coinciden con el detalle nominal de respuestas en el 100 % de los casos.

### Agregar RF-APR-102

**RF-APR-102.** Cada aprobador puede consultar, dentro de la solicitud asignada, el estado general y las respuestas registradas por los demás aprobadores del mismo grupo, incluyendo decisión, observación y propuesta de fecha u hora. Un aprobador no puede editar ni eliminar respuestas de otro.

**Criterio de aceptación:** Respuestas compartidas visibles dentro del grupo; cero modificaciones cruzadas entre aprobadores.

### Reemplazar RF-APR-096

**RF-APR-096.** El resultado consolidado muestra el avance de las respuestas y no ejecuta automáticamente la decisión final sobre la participación. Cuando todos los aprobadores hayan respondido, o se cumpla la regla de decisión configurada, el Área Promotora recibe una notificación y revisa las respuestas antes de decidir.

**Criterio de aceptación:** Resultado consolidado y notificación verificados; cero decisiones finales automáticas sobre el talento.

### Agregar RF-APR-103

**RF-APR-103.** Después de revisar las respuestas y observaciones, el Área Promotora decide **Aceptar en el evento**, **Rechazar la inscripción** o **Reagendar al talento**. El rechazo y el reagendamiento exigen motivo; la decisión final es la única que se comunica al talento.

**Criterio de aceptación:** Cero rechazos o reagendamientos sin motivo; el talento no recibe respuestas internas de líderes como decisión final.

### Agregar RF-APR-104

**RF-APR-104.** Por defecto, la decisión final espera la respuesta de todos los aprobadores. El Área Promotora podrá decidir anticipadamente solo mediante una acción excepcional con motivo obligatorio, quedando identificados los aprobadores que permanecían pendientes.

**Criterio de aceptación:** Toda decisión anticipada conserva motivo, actor, fecha y aprobadores pendientes.

## 7. Parámetros anuales de capacidad

### Agregar RF-CAP-149

**RF-CAP-149.** For+ administra para cada año el máximo de horas que un colaborador puede dedicar a los eventos cubiertos por GCO. El parámetro es corporativo, se expresa en horas anuales y el sistema deriva de él las bases mensuales o del periodo sin utilizar valores fijos en código.

**Criterio de aceptación:** Parámetro modificable sin despliegue; todas las vistas usan el valor vigente del año consultado.

### Agregar RF-CAP-150

**RF-CAP-150.** Cada modificación del máximo anual conserva año, valor anterior, valor nuevo, actor, fecha, motivo y fuente normativa u operativa. Los valores de un año no sobrescriben los de otro.

**Criterio de aceptación:** Los siete datos están presentes en cada cambio; independencia entre años verificada.

### Agregar RF-CAP-151

**RF-CAP-151.** Cuando For+ modifica el parámetro del año vigente, GCO recalcula las horas disponibles, el ICOD, la saturación y los semáforos desde la vigencia definida, sin modificar las horas ejecutadas históricas. La interfaz advierte el impacto antes de confirmar.

**Criterio de aceptación:** Recálculo verificable; horas ejecutadas históricas sin alteración; confirmación con advertencia de impacto.


# Ajustes V20 — navegación y confirmación de asistencia

## Reemplazar RF-ACC-001
**RF-ACC-001.** GCO se incorpora en PeopleOps como un módulo principal independiente denominado **Gestión de Capacidad Organizacional**, ubicado al mismo nivel jerárquico que **Radar de Competencias**. Ambos se presentan como botones desplegables independientes dentro del menú lateral. Al desplegar GCO se muestran exclusivamente las opciones autorizadas para el usuario según sus permisos; **Crear evento** hace parte del menú interno de GCO para Área Promotora y For+.

**Criterio de aceptación:** Radar de Competencias y Gestión de Capacidad Organizacional se visualizan como módulos hermanos; GCO no está contenido dentro de Radar de Competencias; Crear evento aparece dentro del desplegable de GCO solo para roles autorizados.

## Agregar RF-CAL-078 — Estados personales del calendario
**RF-CAL-078.** Para Colaborador y Líder, el calendario utiliza únicamente estados personales relacionados con su participación: Disponible para inscripción, Inscrito, Pendiente de aprobación, Participación aprobada, Participación rechazada, Asistencia obligatoria, Confirmar asistencia, Asistencia confirmada, Finalizado y Cancelado. No se muestran a estos roles los estados internos de gestión del evento.

**Criterio de aceptación:** cero estados de gestión visibles en el calendario personal; la leyenda y los filtros muestran los mismos estados personales.

## Agregar RF-ASI-125 — Ventana de confirmación
**RF-ASI-125.** El Área Promotora puede habilitar o deshabilitar la ventana de confirmación de asistencia de un evento. Mientras esté habilitada, los participantes aprobados o definidos visualizan el estado **Confirmar asistencia** en su calendario y pueden registrar su confirmación.

**Criterio de aceptación:** el botón Habilitar/Deshabilitar está disponible para el Área Promotora; el estado Confirmar asistencia solo aparece a participantes del evento cuando la ventana está activa.

## Agregar RF-ASI-126 — Estados de confirmación
**RF-ASI-126.** Durante la ventana, el Área Promotora visualiza por persona únicamente **Confirmó asistencia** o **Pendiente**. Los estados Aceptada, Rechazada, Tentativa o Sin respuesta de una invitación de calendario no hacen parte del modelo funcional de confirmación de asistencia de GCO.

**Criterio de aceptación:** la tabla del Área Promotora muestra confirmados y pendientes; cero estados de respuesta de calendario utilizados como confirmación de asistencia.

## Agregar RF-ASI-127 — Cierre automático y manual
**RF-ASI-127.** La confirmación de asistencia se deshabilita automáticamente al finalizar el horario de la última sesión del evento. El Área Promotora también puede cerrarla manualmente. Al cerrarse, toda persona que permanezca pendiente se registra como **No asistente**.

**Criterio de aceptación:** después de la hora de finalización no se permiten nuevas confirmaciones; el 100 % de los pendientes queda como no asistente al cerrar la ventana; la acción queda auditada.

## Agregar RF-ASI-128 — Confirmación del participante
**RF-ASI-128.** El participante confirma su asistencia desde el detalle del evento en el calendario. La acción cambia su estado personal de **Confirmar asistencia** a **Asistencia confirmada** y actualiza inmediatamente el seguimiento del Área Promotora.

**Criterio de aceptación:** una confirmación actualiza ambas vistas en el mismo acto de negocio y no puede registrarse cuando la ventana está deshabilitada.


# V21 — Parametrización anual que alimenta las métricas

## Reemplazar RF-ACC-009
**RF-ACC-009.** Cuando se solicita crear una nueva Área promotora, el formulario exige nombre, descripción, persona gestora, año de la proyección inicial y horas proyectadas de eventos para ese año. El valor es propuesto por el Área promotora y queda sujeto a validación de For+ dentro de la decisión de aprobación.

**Criterio de aceptación:** cero solicitudes de creación de Área promotora enviadas sin año y horas proyectadas mayores que cero; ambos datos visibles para For+ al revisar.

## Agregar RF-ACC-012
**RF-ACC-012.** Cuando For+ crea directamente una nueva Área promotora, debe registrar en el mismo acto el año y las horas proyectadas de eventos del Área para ese año. La creación del catálogo y la creación de la proyección anual se ejecutan como una única acción de negocio.

**Criterio de aceptación:** cero Áreas promotoras creadas por For+ sin una proyección anual inicial; Área y proyección quedan disponibles en el mismo acto.

## Reemplazar RF-CAP-134
**RF-CAP-134.** For+ administra por año el máximo de horas que un colaborador puede dedicar a los eventos cubiertos por GCO. El parámetro se expresa en horas anuales; el sistema deriva el equivalente mensual y lo utiliza como denominador del ICOD, horas disponibles, niveles de ocupación, semáforos y mapa de saturación. No existen valores fijos embebidos en código.

**Criterio de aceptación:** parámetro consultable y editable por año sin despliegue; todas las métricas mencionadas usan el valor vigente del año consultado.

## Reemplazar RF-CAP-146
**RF-CAP-146.** For+ administra las horas proyectadas anuales de cada Área promotora por año. El Área promotora propone el valor inicial al solicitar su creación, pero después de aprobada solo For+ puede crear, editar o actualizar la proyección. Cada año conserva un registro independiente.

**Criterio de aceptación:** For+ puede registrar y editar valores para el año actual o un nuevo año; cero modificaciones realizadas por el Área promotora después de la aprobación; independencia entre años verificada.

## Agregar RF-CAP-149
**RF-CAP-149.** Al inicio de cada año, For+ debe registrar o confirmar las horas proyectadas de todas las Áreas promotoras activas y el máximo anual permitido por colaborador. El sistema identifica las Áreas sin parametrización para el año y no presenta indicadores de cumplimiento como definitivos mientras falte la base.

**Criterio de aceptación:** listado de Áreas con y sin proyección para el año; advertencia visible cuando falta el parámetro; cero porcentajes calculados usando valores de otro año por defecto.

## Agregar RN-28 — Fuentes de las métricas de capacidad
Las métricas de capacidad utilizan dos parámetros distintos y no intercambiables: (1) máximo anual permitido por colaborador, administrado por For+, y (2) horas proyectadas anuales de cada Área promotora, propuestas en su creación y administradas posteriormente por For+. El primero alimenta ICOD, disponibilidad y saturación de personas; el segundo alimenta cumplimiento, utilización y planeación del Área promotora.

## Ajustar CU de creación de Área promotora
El solicitante selecciona Crear una nueva Área promotora → registra nombre, persona gestora, descripción, año y horas proyectadas del año → envía a For+ → For+ revisa la información y puede aprobar, devolver o rechazar → al aprobar, el Área se incorpora al catálogo y la proyección anual queda creada para el año informado.

## Agregar CU — Administrar parámetros anuales
For+ abre Administración → selecciona el año → registra o edita el máximo anual permitido por colaborador → registra o edita las horas proyectadas de cada Área promotora → el sistema conserva los valores por año y recalcula las métricas que dependan de la vigencia seleccionada, sin sobrescribir años anteriores.


# Ajustes V22 — aprobadores múltiples desde Directorio Activo

## Reemplazar RF-EVT-233
**RF-EVT-233.** El campo de líderes o aprobadores se alimenta exclusivamente desde el Directorio Activo corporativo y permite selección múltiple. La interfaz muestra nombre, cargo y correo de cada persona; no admite digitación libre de direcciones. Las solicitudes se generan simultáneamente para todos los aprobadores seleccionados.

**Criterio de aceptación:** cero correos capturados como texto libre; selección múltiple operativa; todos los aprobadores reciben la solicitud en el mismo acto de negocio.

## Reemplazar RF-APR-090
**RF-APR-090.** El Área Promotora puede solicitar aprobación formal para una o varias personas seleccionando uno o varios líderes o aprobadores desde el Directorio Activo. La misma persona puede tener varios aprobadores y la solicitud conserva la regla de decisión configurada.

**Criterio de aceptación:** solicitud creada con personas, aprobadores y regla; cero solicitudes sin al menos un aprobador activo.

## Agregar RF-APR-101 — Resumen por talento
**RF-APR-101.** En la tabla de personas inscritas o invitadas, el Área Promotora visualiza por cada talento: total de aprobadores a quienes se envió la solicitud, cantidad pendiente, cantidad aprobada, cantidad rechazada y las observaciones registradas por cada aprobador.

**Criterio de aceptación:** los contadores coinciden con el detalle de respuestas; cada observación se identifica con el aprobador que la registró.

## Agregar RF-APR-102 — Envío simultáneo
**RF-APR-102.** Cuando se seleccionan varios aprobadores, todas las solicitudes se lanzan simultáneamente. La respuesta de un aprobador no condiciona el envío a los demás.

**Criterio de aceptación:** misma fecha y activador de envío para todos los aprobadores; cero secuencias implícitas.

## Agregar RF-APR-103 — Visibilidad del progreso
**RF-APR-103.** El progreso de aprobación se actualiza con cada respuesta sin ocultar las anteriores. El Área Promotora puede consultar en una sola vista los aprobadores, sus decisiones, observaciones y propuestas de reprogramación.

**Criterio de aceptación:** actualización inmediata de pendientes, aprobados y rechazados; histórico completo visible y no editable por el Área Promotora.

# Complemento V23 — visibilidad de parametrización y datos de demostración

## RF-ACC-013 — Acceso visible a la administración anual
For+ dispone en el menú lateral de un botón desplegable denominado Administración. Dentro de este se presenta la opción Parámetros anuales de capacidad, que dirige a la pantalla donde se administran el máximo anual permitido por colaborador y las horas proyectadas anuales de las Áreas promotoras.

Criterio de aceptación: la opción es visible únicamente para For+; se accede en máximo dos acciones desde cualquier pantalla; ambos parámetros están identificados como bloques independientes.

## RF-CAP-152 — Pantalla unificada de bases anuales
La pantalla Parámetros anuales de capacidad presenta separadamente: a) el máximo anual permitido por colaborador a nivel compañía, y b) las horas proyectadas por cada Área promotora y año. Cada bloque informa las métricas que dependen del parámetro y permite consultar y editar valores por año.

Criterio de aceptación: For+ puede consultar y modificar ambos parámetros sin navegar a módulos distintos; cambiar un parámetro no modifica el otro; los valores se conservan de forma independiente por año.

## Nota de datos de demostración
En ambientes de demostración se debe disponer de al menos un evento por cada mes del año con estado personal Confirmar asistencia para un usuario Colaborador y un usuario Líder. Estos registros permiten probar navegación, filtros y confirmación sin depender de la fecha real. La permanencia artificial de la ventana activa aplica únicamente a datos de demostración y no modifica la regla productiva de cierre automático al finalizar la última sesión.

Criterio de aceptación: al navegar por cada mes del año, los usuarios de demostración definidos encuentran al menos un evento en estado Confirmar asistencia; en producción no existe excepción al cierre por horario.
