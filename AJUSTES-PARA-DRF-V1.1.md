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
