# 🏨 SweetNest: reservas de alojamiento (Frontend)

![Logo SweetNest](https://raw.githubusercontent.com/LethalCode23/SweetNestUI/main/src/assets/SweetNestLogo.ico)

Aplicación web de **SweetNest** para buscar alojamientos por destino y fechas, ver su detalle, reservar una unidad y
recibir la confirmación por correo. Los anfitriones gestionan las reservas de sus hoteles y el administrador gestiona
el catálogo y los permisos desde un panel.

> Backend (API REST, Spring Boot): [LethalCode23/SweetNestApp](https://github.com/LethalCode23/SweetNestApp)
> Proyecto Final: Certified Professional Developer (Digital House).

---

## 📑 Contenido

- [🛠️ Tecnologías](#️-tecnologías)
- [📦 Instalación local](#-instalación-local)
- [⚙️ Configuración del frontend](#️-configuración-del-frontend)
- [✨ Funcionalidades](#-funcionalidades)
- [🔌 Endpoints que consume](#-endpoints-que-consume)
- [🧪 Testing](#-testing)
- [🚀 Deploy](#-deploy)
- [💡 Decisiones técnicas](#-decisiones-técnicas)
- [📁 Estructura del proyecto](#-estructura-del-proyecto)

---

## 🛠️ Tecnologías

| Tecnología | Versión | Uso |
| --- | --- | --- |
| React | 19.2 | Librería de UI |
| Vite | 7.2 | Servidor de desarrollo y build |
| React Router DOM | 6.30 | Rutas (`createBrowserRouter`) y rutas protegidas |
| MUI (Material UI) | 7.3 | Componentes base (+ Emotion) |
| MUI X Date Pickers + dayjs | 9.17 · 1.11 | Calendario de fechas con días ocupados |
| Axios | 1.14 | Cliente HTTP con interceptor `Authorization: Bearer` |
| React Hook Form + Yup | 7.72 · 1.7 | Formularios y validación |
| lucide-react | 1.24 | Iconos |
| ESLint | 9.39 | Análisis estático |

**Backend** (repo aparte): Java 17 · Spring Boot 4.0.2 · JWT · H2. Ver
[SweetNestApp](https://github.com/LethalCode23/SweetNestApp).

---

## 📦 Instalación local

### Requisitos previos

- **Node.js 20.19+ o 22.12+** (lo exige Vite 7; verificar con `node -v`) y **npm**.
- **Git**.
- El **backend corriendo** en `http://localhost:8080` (ver
  [instalación del backend](https://github.com/LethalCode23/SweetNestApp#-instalación-local)).

### Pasos

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/LethalCode23/SweetNestUI.git
   cd SweetNestUI
   ```

2. **Instalar las dependencias**

   ```bash
   npm install
   ```

3. **(Opcional) Configurar las variables de entorno:** ver
   [Configuración del frontend](#️-configuración-del-frontend). Sin `.env` se usa el backend local.

4. **Levantar el servidor de desarrollo**

   ```bash
   npm run dev
   ```

5. Abrir <http://localhost:5173>. Hay que usar este puerto, porque es el único origen que acepta el CORS del backend.

**Usuarios de prueba** (los crea el backend al arrancar):

| Email | Contraseña | Perfil |
| --- | --- | --- |
| `admin@sweetnest.com` | `Admin123` | Administrador |
| `usuario@sweetnest.com` | `Usuario123` | Usuario (huésped) |
| `anfitrion@sweetnest.com` | `Anfitrion123` | Usuario anfitrión de hoteles |

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (puerto 5173) |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Vista previa del build |
| `npm run lint` | Análisis estático con ESLint |

---

## ⚙️ Configuración del frontend

Las URLs del backend se leen de variables **`VITE_*`**, en `src/Environments/Environment.js`. La plantilla está en
**[`.env.example`](./.env.example)**:

```bash
cp .env.example .env    # en Windows: copy .env.example .env
```

| Variable | Para qué sirve | Valor por defecto |
| --- | --- | --- |
| `VITE_API_URL` | Base de la API REST (la usa `src/services/api.js`) | `http://localhost:8080/api` |
| `VITE_API_URL_IMG` | Base para cargar las imágenes de hoteles | `http://localhost:8080` |

> Si cambias el `.env`, reinicia `npm run dev`: Vite lee las variables solo al arrancar. `.env` está en `.gitignore`.

---

## ✨ Funcionalidades

### Público (sin sesión)

| Funcionalidad | Ruta | Descripción |
| --- | --- | --- |
| Home | `/` | Buscador (destino con autocompletado y fechas) y cuadrícula de hoteles |
| Búsqueda | `/hoteles` | Resultados con filtros (destino, fechas, categorías, precio) y paginación |
| Detalle de hotel | `/hoteles/:id` | Galería, características, políticas, ubicación, reseñas, compartir en redes y calendario con fechas ocupadas |
| Login / Registro | `/login`, `/register` | JWT. Al registrarse llega un correo de bienvenida |

### Usuario con sesión

| Funcionalidad | Ruta | Descripción |
| --- | --- | --- |
| Reservar | `/hoteles/:id` (card de reserva) | Elegir fechas, unidad libre y huéspedes; revisar los datos y agregar hora de llegada y comentarios. Si no hay sesión, pasa por el login y vuelve con todo elegido |
| Confirmación | `/reservas/:id/confirmacion` | Resumen de la reserva y aviso de que **se envió el correo de confirmación** |
| Mis reservas | `/dashboard/my-reservations` | Filtros por estado y fecha, cancelar e historial de cada reserva |
| Favoritos | `/favoritos` | Hoteles marcados con el corazón |
| Valorar | detalle del hotel | Puntuación y comentario después de una estadía terminada |

### Anfitrión y administrador (`/dashboard`, según los permisos del perfil)

| Módulo | Ruta |
| --- | --- |
| Reservas recibidas (confirmar) | `/dashboard/incoming-reservations` |
| Hoteles (+ unidades, imágenes, políticas, características) | `/dashboard/hotels` |
| Tipos de alojamiento | `/dashboard/type-hotels` |
| Países / Departamentos / Ciudades | `/dashboard/countries`, `/departments`, `/cities` |
| Categorías / Características | `/dashboard/categories`, `/features` |
| Usuarios (incluye marcar anfitrión) | `/dashboard/users` |
| Perfiles y permisos (RBAC) | `/dashboard/profiles`, `/dashboard/profiles/:profileId/permissions` |

El menú del panel se arma según los permisos del perfil: módulo → submódulo → acción R/C/U/D.

---

## 🔌 Endpoints que consume

El front consume la API de [SweetNestApp](https://github.com/LethalCode23/SweetNestApp). Los principales, con su
columna de autenticación, están en la
[tabla de endpoints del backend](https://github.com/LethalCode23/SweetNestApp#-endpoints-principales).

Cada módulo tiene su service en `src/services/<modulo>Services/`. Los más usados:

| Service | Endpoints |
| --- | --- |
| `AuthServices` | `POST /auth/login`, `POST /auth/register` |
| `hotelServices` | `GET /hotel/findByHotel`, `GET /hotel/findDetailById/{id}`, `GET /hotel/suggestions` |
| `reservationServices` | `POST /reservations`, `GET /reservations/me`, `GET /reservations/{id}`, `PATCH /{id}/confirm` · `/cancel` |
| `favoriteServices` · `reviewServices` | `/favorites`, `/reviews/hotel/{hotSec}` |

La tabla completa de services está en [docs/ARQUITECTURA.md](./docs/ARQUITECTURA.md).

---

## 🧪 Testing

```bash
npm run lint    # ESLint
npm run build   # build de producción: falla si hay errores de compilación
```

- Cada cambio se verifica con **build + lint**.
- El front **no tiene tests automatizados propios** (no hay Vitest ni Jest). La lógica de negocio se prueba en el
  backend con 239 tests de integración y unitarios (ver
  [Testing del backend](https://github.com/LethalCode23/SweetNestApp#-testing)).
- **Pruebas manuales por historia de usuario**, en el entorno local con el backend corriendo:

| ID | Escenario | Resultado esperado | Estado |
| --- | --- | --- | --- |
| TC-01 | Header al hacer scroll | Queda fijo arriba | ✅ Pass |
| TC-02 | Vista en celular | Diseño responsivo sin errores | ✅ Pass |
| TC-03 | Registrar un producto con nombre duplicado | Alerta de error y no se guarda | ✅ Pass |
| TC-04 | Catálogo del home | Orden aleatorio sin repetidos | ✅ Pass |

Plan de pruebas manuales del backend:
[PLAN_DE_PRUEBAS.md](https://github.com/LethalCode23/SweetNestApp/blob/main/PLAN_DE_PRUEBAS.md).

---

## 🚀 Deploy

El proyecto **no está desplegado**: se ejecuta en local siguiendo la [instalación](#-instalación-local). Para
desplegarlo (por ejemplo en Vercel o Netlify) bastaría con definir `VITE_API_URL` y `VITE_API_URL_IMG` apuntando al
backend publicado.

---

## 💡 Decisiones técnicas

- **Capas:** `pages/` → `components/` → `services/` → `services/api.js` (axios + token) → `Environment.js`. Ningún
  componente llama a axios directamente.
- **Seguridad en el cliente:** `ProtectedRoute` exige sesión y el submódulo correspondiente, y `AuthContext` expone
  `hasSubmodulePermission` y `hasActionPermission` para mostrar u ocultar acciones. El backend vuelve a validar todo.
- **Mensajes de error claros:** se muestra el `message` que devuelve el backend, con mensajes propios para los códigos
  de negocio (por ejemplo, "la unidad ya está reservada en esas fechas").
- **Reserva sin perder datos:** sin sesión, lo elegido se guarda en `sessionStorage` y se recupera después del login.
- **Estilos:** CSS Modules por componente y un sistema de diseño con tokens `--sn-*` para el panel (ver
  [DESIGN.md](./DESIGN.md)).
- **Configuración por entorno:** las URLs del backend vienen de variables `VITE_*`.

Más documentación: [docs/ARQUITECTURA.md](./docs/ARQUITECTURA.md) · [DESIGN.md](./DESIGN.md) ·
[docs/BITACORA.md](./docs/BITACORA.md) · [docs/DEUDA_TECNICA.md](./docs/DEUDA_TECNICA.md).

---

## 📁 Estructura del proyecto

```text
src/
├── App.jsx            # Rutas (createBrowserRouter)
├── Environments/      # Environment.js: URLs de la API (variables VITE_*)
├── components/        # Componentes por módulo (Hotel, HotelDetail, Reservations, User, ui/, layout/…)
├── constants/         # MODULES y ACTIONS (R/C/U/D) del RBAC, formatos
├── context/           # AuthContext (sesión + permisos), FavoritesContext
├── guards/            # ProtectedRoute
├── hooks/             # Hooks reutilizables (useFavoriteToggle)
├── pages/             # Páginas públicas y del panel
├── services/          # api.js (axios) + un service por módulo
├── styles/            # tokens.css, admin-kit.css, globales
├── Js/ · Utils/       # Constantes y utilidades de permisos
└── assets/            # Logo e imágenes
```

---

## 🎨 Diseño

Paleta de colores:

![Paleta de Colores](https://raw.githubusercontent.com/LethalCode23/SweetNestUI/main/src/assets/PaletadeColores.png)
