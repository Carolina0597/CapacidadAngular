# Ajustes v15.1

- Corrección de compilación Angular en `operations.component.ts`.
- Se eliminó el uso de una aserción TypeScript (`as ActivityType`) dentro de una interpolación de plantilla Angular, sintaxis que el parser de plantillas no admite.
- Se agregó el método `activityLabel()` en el componente para resolver la etiqueta del tipo de actividad desde TypeScript.
- Se conserva el evento de ejemplo sin inscripción con aprobación de líder en la vista de colaborador.
