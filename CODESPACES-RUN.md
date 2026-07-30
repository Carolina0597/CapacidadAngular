# Ejecución en GitHub Codespaces

1. Verifica Node 24.15.0: `node -v`.
2. Instala dependencias: `npm install`.
3. Compila: `npm run build`.
4. Ejecuta: `npm start`.
5. Abre el puerto 4200 desde la pestaña **PUERTOS**.

El proyecto incluye `.devcontainer/devcontainer.json` para reenviar automáticamente el puerto 4200. Si el Codespace ya existía antes de agregar este archivo, usa **Codespaces: Rebuild Container** una sola vez para aplicar la configuración.
