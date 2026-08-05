# Ajuste V25.1 — Corrección de compilación

Se agregó el método `setDirectoryPeople(event)` al componente `EfPeopleSelectorComponent`.
El método procesa la selección múltiple del Directorio Activo y actualiza la señal `selected`.
Esto corrige el error TS2339 reportado por Angular en `steps.component.ts`.
