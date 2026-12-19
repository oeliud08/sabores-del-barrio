# Sabores del Barrio

Directorio de restaurantes de barrio: catálogo público sin login y panel
para que cada restaurante publique y administre su negocio. Los pedidos se
arman en la página y se envían al WhatsApp del restaurante.

## Estructura

- `backend/` — Django + Django REST Framework (API, cuentas, restaurantes).
- `frontend-client/` — catálogo público en React/Vite.
- `frontend-restaurante/` — panel del restaurante en React/Vite.

## Flujo de ramas

- `main` es producción. No se trabaja directo ahí.
- `MuseCoding` es desarrollo: ahí va todo el trabajo nuevo.
- El Pull Request de `MuseCoding` hacia `main` es la puerta de aprobación:
  se revisa archivo por archivo y solo con checks en verde se hace merge.
- Al mergear a `main`, Cloudflare redespliega los frontends y el backend
  se actualiza con pull + Reload en PythonAnywhere.

## Builds de Cloudflare

Cada frontend es un Worker con build automático desde GitHub, incluyendo
builds preview para ramas que no son `main`:

- `sabores-del-barrio`: root `frontend-client`, build `npm run build`,
  deploy `npx wrangler deploy`.
- `sabores-restaurantes`: root `frontend-restaurante`, build
  `npm run build`, deploy `npx wrangler deploy`.

El root directory de cada build debe ser la carpeta de su frontend, no la
raíz del repo.
