# TAE

Aplicación web de Tecnologías Administrativas ELAD, desarrollada con React, TypeScript y Vite.

## Desarrollo

Requiere Node.js 20.19+ en la rama 20 o Node.js 22.12+.

```sh
npm ci
npm run dev
```

El servidor de desarrollo inicia en http://localhost:3000. `npm start` ejecuta el mismo servidor.

Para configurar la URL pública de la API del blog, define `VITE_PUBLIC_API_URL` en `.env.local`. La variable existente `REACT_APP_PUBLIC_API_URL` también se admite.

## Pruebas y producción

- `npm test` ejecuta las pruebas una vez.
- `npm run test:watch` vuelve a ejecutar las pruebas cuando cambian los archivos.
- `npm run build` comprueba los tipos y genera la versión de producción en `build/`.
- `npm run preview` sirve localmente la compilación de producción.

Al publicar `build/`, configura el servidor para servir `index.html` en las rutas de la aplicación que no correspondan a archivos estáticos. Así funcionan las visitas directas a rutas de React Router.
