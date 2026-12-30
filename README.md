<div align="center">

<img src="frontend-client/src/assets/sabores-logo.svg" alt="Sabores del Barrio" width="240" />

# Sabores del Barrio

**Encuentra tu antojo cerca de ti y pide directo al negocio, sin comisiones.**

Directorio web de restaurantes y negocios de comida locales. Los clientes
consultan menús cercanos sin crear una cuenta; cada negocio administra su
ficha, sus platillos y sus pedidos desde su propio panel.

[![Producción](https://img.shields.io/badge/producción-en_línea-1f7a3d?style=flat-square)](https://sabores-del-barrio.oeliud8.workers.dev/)
[![Django](https://img.shields.io/badge/Django-6.1.4-092e20?style=flat-square&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![Django REST Framework](https://img.shields.io/badge/DRF-3.18.3-a30000?style=flat-square)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Último commit](https://img.shields.io/github/last-commit/oeliud08/sabores-del-barrio?style=flat-square)](https://github.com/oeliud08/sabores-del-barrio/commits/main)

**[Abrir el catálogo](https://sabores-del-barrio.oeliud8.workers.dev/)** ·
**[Panel para restaurantes](https://sabores-restaurantes.oeliud8.workers.dev/)** ·
**[API pública](https://saboresdelbarrio.pythonanywhere.com/api/restaurants/)**

</div>

## Por qué existe

En muchas colonias, el menú del día se anuncia una y otra vez en grupos de
WhatsApp o Facebook. El mensaje se pierde entre decenas de publicaciones, los
precios quedan desactualizados y el cliente tiene que preguntar de nuevo qué
hay, cuánto cuesta y si el negocio sigue abierto.

Sabores del Barrio pone esa información en un solo lugar:

- El negocio publica su menú una vez y lo actualiza cuando cambia.
- El cliente ve solo negocios abiertos cerca de su ubicación.
- El pedido se arma en la página y llega directo al WhatsApp del negocio.
- No hay comisión por pedido ni suscripción para aparecer en el catálogo.

El proyecto nació en **Real Castilla, Hidalgo**, y está pensado para crecer
colonia por colonia en México. Se sostiene con donaciones voluntarias.

> **Voilà, ya no tienes que hacer spam.**

## Qué puede hacer cada quien

### Clientes

- Entrar sin cuenta ni contraseña.
- Compartir su ubicación para ver negocios abiertos dentro de un radio de
  **15 km**, ordenados por cercanía.
- Buscar platillos y filtrar por categoría.
- Ver fotos del negocio, horario, formas de pago, información de entrega y
  menú completo.
- Ampliar las fotos de los platillos y ver cuáles están agotados.
- Armar un pedido con cantidades, nombre, WhatsApp, nota para el negocio y
  elección entre recoger en tienda o entrega a domicilio.
- Enviar el pedido por WhatsApp con su folio. El pago y la confirmación final
  se acuerdan directamente con el negocio.
- Usar la interfaz en modo claro u oscuro, en móvil o escritorio.

### Restaurantes y negocios de comida

- Registrarse por su cuenta, sin esperar aprobación manual.
- Confirmar su correo electrónico antes de iniciar sesión.
- Publicar nombre, descripción, categoría, ubicación, WhatsApp, horario,
  días de servicio, entrega y formas de pago.
- Subir hasta tres fotos del negocio y elegir la foto de portada.
- Crear, editar y eliminar platillos con precio, descripción breve y foto.
- Marcar platillos como agotados y abrir o cerrar el negocio con un toque.
- Recibir pedidos en una bandeja propia y moverlos por los estados
  **Nuevo → Preparando → Listo → Entregado**, o cancelarlos.
- Consultar estadísticas de los últimos siete días: vistas de la ficha,
  clics a WhatsApp, pedidos armados y platillos más pedidos.

### Pedidos

Cada pedido confirmado desde el catálogo se guarda en la API y también se
envía al WhatsApp del restaurante. El registro conserva una copia del nombre
y precio de cada platillo al momento de pedir, de modo que editar el menú
después no reescribe pedidos anteriores.

Sabores del Barrio no procesa pagos ni cobra comisión. La relación comercial
sigue siendo directa entre el cliente y el negocio.

## Arquitectura

```mermaid
flowchart LR
    Cliente["Cliente<br/>sin cuenta"] --> Catalogo["Catálogo web<br/>React + Vite"]
    Negocio["Restaurante<br/>con cuenta"] --> Panel["Panel del negocio<br/>React + Vite"]
    Catalogo --> API["API REST<br/>Django + DRF"]
    Panel --> API
    API --> DB[("SQLite")]
    API --> Media["Fotos<br/>media/"]
    Catalogo --> WhatsApp["WhatsApp del negocio"]
    Panel --> WhatsApp
```

| Parte | Tecnología | Responsabilidad |
| --- | --- | --- |
| `frontend-client/` | React 19, Vite 8 | Catálogo público, ubicación, búsqueda, detalle y armado del pedido |
| `frontend-restaurante/` | React 19, Vite 8 | Registro, acceso, ficha del negocio, menú, pedidos y estadísticas |
| `backend/` | Django 6.1.4, Django REST Framework 3.18.3 | API, cuentas, restaurantes, menús, fotos, pedidos y eventos |
| Base de datos | SQLite | Datos de producción y desarrollo local |
| Imágenes | Pillow | Reducción y conversión de fotos subidas a WebP |
| Frontends en producción | Cloudflare Workers | Publicación de los archivos estáticos generados por Vite |
| Backend en producción | PythonAnywhere | API Django, base de datos y archivos multimedia |

Las aplicaciones Android de Sabores del Barrio viven en un repositorio
separado y consumen esta misma API:
[oeliud08/sabores-del-barrio-android](https://github.com/oeliud08/sabores-del-barrio-android).

## Estructura del repositorio

```text
sabores-del-barrio/
├── backend/
│   ├── accounts/              # Registro, acceso y confirmación por correo
│   ├── config/                # Configuración y rutas principales de Django
│   ├── restaurants/           # Negocios, menú, fotos, pedidos y estadísticas
│   ├── manage.py
│   └── requirements.txt
├── frontend-client/
│   ├── public/                # Favicon y recursos públicos
│   ├── src/
│   │   ├── assets/            # Logo de Sabores y de EliudSystems
│   │   ├── components/        # Tarjetas, detalle, buscador y modales
│   │   ├── pages/             # Catálogo
│   │   └── services/          # Cliente de API y geolocalización
│   ├── package.json
│   └── wrangler.jsonc
├── frontend-restaurante/
│   ├── public/
│   ├── src/
│   │   ├── components/        # Formularios de acceso, negocio y menú
│   │   ├── pages/             # Acceso, registro y panel
│   │   └── services/          # Cliente de API, ubicación y fotos
│   ├── package.json
│   └── wrangler.jsonc
└── README.md
```

## Desarrollo local

### Requisitos

- Git
- Python 3.13
- Node.js 22 LTS y npm

### 1. Clonar el repositorio

```bash
git clone https://github.com/oeliud08/sabores-del-barrio.git
cd sabores-del-barrio
```

### 2. Backend

Crea el entorno virtual e instala las dependencias:

```bash
cd backend
python -m venv .venv
```

Activa el entorno según tu sistema:

```bash
# Linux o macOS
source .venv/bin/activate
```

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

Después:

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

La API local queda en `http://127.0.0.1:8000/api/`. El listado público se
puede consultar en `http://127.0.0.1:8000/api/restaurants/`.

Para entrar al administrador de Django, crea un superusuario local:

```bash
python manage.py createsuperuser
```

### 3. Catálogo de clientes

En otra terminal, desde la raíz del repositorio:

```bash
cd frontend-client
npm ci
npm run dev
```

Vite mostrará la dirección local, normalmente `http://localhost:5173/`.

### 4. Panel de restaurantes

En una tercera terminal, desde la raíz del repositorio:

```bash
cd frontend-restaurante
npm ci
npm run dev -- --port 5174
```

El panel local queda en `http://localhost:5174/`.

## Variables de entorno

Los secretos nunca se guardan en Git. El archivo `.env` del backend está
ignorado por el repositorio y debe crearse localmente o en el servidor.

### Backend: `backend/.env`

```dotenv
DJANGO_SECRET_KEY=genera-una-clave-propia
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
FRONTEND_RESTAURANTE_URL=http://localhost:5174
DEFAULT_FROM_EMAIL=Sabores del Barrio <tu-correo@example.com>
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_HOST_USER=tu-correo@example.com
EMAIL_HOST_PASSWORD=tu-contraseña-de-aplicación
EMAIL_USE_TLS=True
```

En producción, `DJANGO_DEBUG` debe ser `False`, la clave debe ser única y
`DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` y
`FRONTEND_RESTAURANTE_URL` deben apuntar a los dominios reales.

### Frontends

Cada frontend puede usar un archivo `.env.local` para desarrollo:

```dotenv
# frontend-client/.env.local
VITE_API_URL=http://127.0.0.1:8000/api
VITE_RESTAURANTE_URL=http://localhost:5174
```

```dotenv
# frontend-restaurante/.env.local
VITE_API_URL=http://127.0.0.1:8000/api
```

Los archivos `.env.production` del repositorio contienen únicamente las URL
públicas de producción; no contienen contraseñas ni claves.

## Comandos útiles

### Backend

```bash
cd backend
python manage.py check
python manage.py test
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

### Frontends

Ejecuta estos comandos dentro de `frontend-client/` o
`frontend-restaurante/`, según corresponda:

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

## API principal

Base en producción: `https://saboresdelbarrio.pythonanywhere.com/api/`

| Método | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| `GET` | `/restaurants/` | Público | Listar negocios y sus menús |
| `GET` | `/restaurants/{id}/` | Público | Consultar un negocio |
| `POST` | `/restaurants/{id}/orders/` | Público | Registrar un pedido del catálogo |
| `POST` | `/restaurants/{id}/events/` | Público | Registrar eventos anónimos de actividad |
| `POST` | `/accounts/register/` | Público | Registrar la cuenta de un negocio |
| `POST` | `/accounts/login/` | Público | Iniciar sesión |
| `POST` | `/accounts/verify-email/` | Público | Confirmar el correo |
| `POST` | `/accounts/resend-verification/` | Público | Reenviar la confirmación |
| `GET`, `PUT` | `/restaurants/my/` | Con token | Consultar o actualizar el negocio propio |
| `GET`, `POST` | `/restaurants/my/menu/` | Con token | Consultar o crear platillos |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/restaurants/my/menu/{id}/` | Con token | Administrar un platillo |
| `GET` | `/restaurants/my/orders/` | Con token | Consultar pedidos recibidos |
| `PATCH` | `/restaurants/my/orders/{id}/` | Con token | Cambiar el estado de un pedido |
| `GET` | `/restaurants/my/stats/` | Con token | Estadísticas de los últimos siete días |

## Despliegue

### Frontends en Cloudflare Workers

Cada frontend es un Worker independiente conectado a este repositorio:

| Worker | Carpeta raíz | Build | Despliegue |
| --- | --- | --- | --- |
| `sabores-del-barrio` | `frontend-client` | `npm run build` | `npx wrangler deploy` |
| `sabores-restaurantes` | `frontend-restaurante` | `npm run build` | `npx wrangler deploy` |

La carpeta raíz de cada build debe ser la de su frontend, no la raíz del
repositorio. Cloudflare despliega producción desde `main`; los builds de
vista previa para otras ramas están desactivados.

### Backend en PythonAnywhere

El backend de producción vive en PythonAnywhere. Después de fusionar cambios
que afecten a Django, el servidor se actualiza con:

```bash
cd ~/sabores-del-barrio
git pull origin main
cd backend
~/.virtualenvs/sabores-env/bin/python manage.py migrate
```

Después se recarga la aplicación web desde la pestaña **Web** de
PythonAnywhere. Las variables de entorno y la base de datos de producción
permanecen en el servidor; no forman parte del repositorio.

## Flujo de ramas

- **`main` es producción.** Cloudflare publica los frontends desde esta rama.
- **`MuseCoding` es desarrollo.** Antes de trabajar, se sincroniza desde
  `main`.
- Los cambios normalmente llegan a producción mediante un Pull Request de
  `MuseCoding` hacia `main`, revisado antes de fusionar.
- Solo se trabaja directo en `main` cuando el responsable del proyecto lo pide
  expresamente para una corrección concreta.
- Si un cambio incluye migraciones, también debe ejecutarse `migrate` en
  PythonAnywhere antes de dar el despliegue por terminado.

## Privacidad y seguridad

- Los clientes no necesitan cuenta para consultar el catálogo ni pedir.
- Al enviar un pedido, el nombre, WhatsApp, dirección de entrega y nota que
  el cliente escribe se guardan para que el negocio pueda atenderlo.
- Las estadísticas del panel se basan en eventos de actividad del negocio;
  esos eventos no guardan nombre, teléfono ni dirección IP del cliente.
- Las cuentas de restaurante requieren confirmación por correo.
- Las contraseñas y claves de producción viven fuera del repositorio.
- Las fotos de un negocio y su menú solo deben publicarse con permiso de su
  propietario.

## Estado del proyecto

Sabores del Barrio está **en producción desde diciembre de 2026**. El
catálogo, el panel, la API, los pedidos por WhatsApp y la bandeja de pedidos
del negocio ya funcionan como un circuito completo.

El trabajo actual se concentra en sumar negocios completos —con fotos, menú y
precios— y en pulir la experiencia a partir del uso real de clientes y
restaurantes.

### Siguientes pasos previstos

- Recuperación de contraseña por correo.
- Dominio propio y correo transaccional dedicado.
- Páginas públicas de términos y privacidad.
- Estadísticas más completas para los negocios.
- Continuar las aplicaciones Android para clientes y negocios.
- Evaluar una migración gradual de los frontends a TypeScript.

Estos puntos son planes de trabajo, no funciones disponibles todavía.

## Contribuir

Las propuestas son bienvenidas mediante issues y Pull Requests. Para que una
contribución sea fácil de revisar:

1. Explica el problema que resuelve y cómo comprobar el cambio.
2. Mantén el alcance pequeño y evita mezclar refactorizaciones no relacionadas.
3. No incluyas contraseñas, tokens, datos personales ni información real de
   negocios sin permiso.
4. Ejecuta las pruebas o builds de la parte que modifiques.
5. Si cambias modelos de Django, incluye la migración correspondiente.

## Licencia

Este repositorio no incluye actualmente un archivo `LICENSE`. Por tanto, el
código se publica para consulta y portafolio, pero no se concede todavía un
permiso general de uso, copia o redistribución.

---

<div align="center">

Hecho en México por **[EliudSystems](https://eliudsystems.onrender.com/#inicio)**

**Sabores del Barrio · Pedidos directos, sin comisiones**

</div>
