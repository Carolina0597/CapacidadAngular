# Ajuste V23.1 - Correccion de compilacion

Se corrigio la inferencia de tipos TypeScript en los datos de demostracion mensuales:

- Los eventos mensuales se tipan como `GcoEvent`.
- Las inscripciones mensuales se tipan como `Enrollment[]`.

Esto evita los errores TS2322 reportados para `estadoInscripcion`, `approvalState`, `estadoCupo`, `estadoCitacion` y `estadoAsistencia`.
