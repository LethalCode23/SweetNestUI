# Arquitectura — SweetNestUI

> Documento técnico del frontend: capas, mapa de rutas, autenticación (JWT), RBAC y capa de
> services. La fuente de verdad de los endpoints es [API.md](https://github.com/LethalCode23/SweetNestApp/blob/main/API.md)
> del backend; aquí solo se registra qué consume cada módulo del cliente.

## Capas

```
main.jsx
  └── App.jsx (createBrowserRouter)
        ├── pages/            # Vistas (públicas y dashboard)
        ├── components/       # Componentes reutilizables y de módulo
        ├── guards/           # ProtectedRoute (sesión + permisos)
        ├── context/          # AuthContext (sesión, módulos, permisos)
        ├── services/         # Capa HTTP por módulo
        │     └── api.js      # instancia axios + interceptor Bearer
        └── Environments/     # Environment.js (URL de la API)
```

Flujo de una petición:

1. Un componente llama a una función de `src/services/<modulo>/*Service.js`.
2. El service usa la instancia `api` de `src/services/api.js`.
3. El interceptor de `api.js` agrega `Authorization: Bearer <token>` desde `localStorage`.
4. La petición sale hacia `Environment.API_URL` (`http://localhost:8080/api`).

## Mapa de rutas

Definidas en `src/App.jsx`. La fuente de verdad es ese archivo; si agregas una ruta, actualiza esta tabla.

### Públicas (layout con Navbar + Footer)

| Ruta | Página | Protección |
| :--- | :--- | :--- |
| `/` | `HomePage` | — |
| `/hoteles` | `HotelSearchPage` | — |
| `/hoteles/:id` | `HotelDetailPage` | — |
| `/reservas/:id/confirmacion` | `ReservationConfirmationPage` | Sesión (`ProtectedRoute` sin submódulo) |
| `/favoritos` | `FavoritesPage` | `ProtectedRoute requiredSubModule="Mis favoritos"` |
| `*` | `NotFoundPage` | — |

### Autenticación (sin layout público)

| Ruta | Página | Protección |
| :--- | :--- | :--- |
| `/login` | `Auth/LoginPage` | — |
| `/register` | `Auth/RegisterPage` | — |

### Panel `/dashboard` (shell `Dashboard` con sidebar + topbar)

| Ruta | Página | `requiredSubModule` |
| :--- | :--- | :--- |
| `/dashboard` | `Dashboard` (Outlet) | sesión válida |
| `/dashboard/hotels` | `HotelsPage` | `Hoteles` |
| `/dashboard/type-hotels` | `HotelTypePage` | `Hoteles` (las acciones usan `Tipos`, pendiente de unificar) |
| `/dashboard/countries` | `CountriesPage` | `Países` |
| `/dashboard/departments` | `DepartmentsPage` | `Departamentos` |
| `/dashboard/cities` | `CitiesPage` | `Ciudades` |
| `/dashboard/categories` | `CategoryPage` | `Categorías` |
| `/dashboard/features` | `FeaturesPage` | `Características` |
| `/dashboard/users` | `UsersPage` | `Usuarios` |
| `/dashboard/profiles` | `ProfilesPage` | `Perfiles` |
| `/dashboard/profiles/:profileId/permissions` | `PermissionsPage` | sesión válida |
| `/dashboard/userProfile` | `UserProfilePage` | sesión válida |
| `/dashboard/favorites` | `FavoritesPage` (`inPanel`) | `Mis favoritos` |
| `/dashboard/my-reservations` | `MyReservationsPage` | `Mis reservas` |
| `/dashboard/incoming-reservations` | `IncomingReservationsPage` | `Reservas recibidas` |

> **Pendiente conocido:** `/dashboard` no tiene ruta `index`; entrar a esa URL pinta el shell con el `<Outlet />` vacío. Ver [DT-011](./DEUDA_TECNICA.md#abiertas).

## Autenticación (JWT)

### Flujo de login

1. `LoginPage` llama a `AuthServices.login(credentials)` → `POST /api/auth/login`.
2. La respuesta trae `{ user, auth: { token } }`.
3. `AuthContext.saveUser(loginData)` persiste en `localStorage`:
   - `token` — JWT usado por el interceptor de `api.js`.
   - `user` — objeto del usuario.
   - `modules` — módulos del perfil, cargados vía `GET /api/profiles/{proId}/modules`.
4. Si se llegó al login desde una página que pedía sesión (`ProtectedRoute` o el corazón de favoritos), viene `location.state.from` y se vuelve ahí; si no, `/` (o `/admin` para admin, ver DT-038).
5. `hasSubmodulePermission(nombre)` evalúa si algún módulo tiene `entryAllowed` y un submódulo con ese nombre.

### Cierre de sesión

`AuthContext.logout()` limpia `user`, `token` y `modules` de `localStorage` y redirige al home/login según el flujo del componente.

### Persistencia

| Clave `localStorage` | Contenido |
| :--- | :--- |
| `token` | JWT (`Bearer`). |
| `user` | Datos del usuario autenticado. |
| `modules` | Árbol de módulos/submódulos/acciones del perfil. |

## RBAC (control de acceso)

### Constantes — `src/constants/modules.js`

| Constante | Valores |
| :--- | :--- |
| `MODULES` | `Hoteles`, `Tipos`, `Países`, `Departamentos`, `Ciudades`, `Categorías`, `Usuarios`, `Perfiles`, `Características`, `Mi Perfil`, `Mis favoritos`, `Mis reservas`, `Reservas recibidas` |
| `ACTIONS` | `LIST: "R"`, `CREATE: "C"`, `UPDATE: "U"`, `DELETE: "D"` |

### Guard — `src/guards/ProtectedRoute.jsx`

```jsx
<ProtectedRoute requiredSubModule="Hoteles">
  <HotelsPage />
</ProtectedRoute>
```

Comportamiento:

1. Sin `user` → `Navigate` a `/login`.
2. Con `requiredSubModule` y `loadingModules` → `null` (espera a que carguen los permisos).
3. Con `requiredSubModule` sin permiso → `Navigate` a `/dashboard`.
4. Si pasa todo → renderiza `children` u `Outlet`.

### Helpers de permisos — `src/context/AuthContext.jsx`

| Helper | Uso |
| :--- | :--- |
| `hasSubmodulePermission(name)` | ¿El perfil puede entrar al submódulo? (evalúa `entryAllowed` + nombre del submódulo) |
| `hasActionPermission(name, code)` | ¿El perfil puede ejecutar una acción (`R`/`C`/`U`/`D`) en el submódulo? |

Los permisos de edición (asignar acciones a un perfil) se gestionan en `/dashboard/profiles/:profileId/permissions` (`PermissionsPage` + `profileServices`).

## Capa de services

Cada módulo tiene su archivo bajo `src/services/`. La base es `Environment.API_URL`.

| Módulo | Archivo | Endpoints que consume (resumen) |
| :--- | :--- | :--- |
| Auth | `AuthServices/AuthServices.jsx` | `POST /auth/login`, `POST /auth/register` |
| Hoteles | `hotelServices/hotelService.js` | `GET /hotel/findByHotel`, `GET /hotel/findDetailById/{id}`, `GET /hotel/all`, `POST /hotel/save`, `PUT /hotel/update/{id}`, `DELETE /hotel/delete/{id}`, `POST /hotel-images/save`, `GET /hotel/suggestions?q=` (público, autocompletado), `GET /hotel/{id}/unavailable-dates?from=&to=` (público, `ApiResponse`; usa `axios` directo sin token, ver DT-036) |
| Unidades e imágenes (en `hotelService.js`) | `hotelServices/hotelService.js` | `GET /hotel-unit/hotel/{id}` (`getUnits`), `GET /hotel-unit/hotel/{id}/available?checkIn=&checkOut=` (`getAvailableUnits`), `POST /hotel-unit`, `PUT /hotel-unit/{id}`, `DELETE /hotel-unit/{id}`, `DELETE /hotel-images/delete/{id}`. Los dos `GET` son públicos, vienen en `ApiResponse` y usan `axios` directo sin token (ver DT-036) |
| Reservas | `reservationServices/reservationService.js` | `POST /reservations` (`{ unitId, checkIn, checkOut, guests, arrivalTime?, comments? }`; el usuario sale del token), `GET /reservations/{id}` (`getReservationById`, página de confirmación), `GET /reservations/{id}/history` (`getReservationHistory`, bitácora de eventos), `GET /reservations/me`, `GET /reservations/incoming`, `PATCH /reservations/{id}/confirm`, `PATCH /reservations/{id}/cancel` (todas en `ApiResponse`; las listas son `Page`) |
| Tipos de alojamiento | `hotelServices/typeHotelService.js` | `GET /hotel-types`, `GET /hotel-types/actives`, `GET /hotel-types/{id}`, `POST /hotel-types`, `PUT /hotel-types/{id}`, `DELETE /hotel-types/{id}` (respuestas en `ApiResponse`) |
| Categorías | `categoryServices/categoryService.js` | `GET /category/all`, `POST /category/save`, `DELETE /category/delete/{id}` |
| Ciudades | `cityServices/cityService.js` | `GET /city/all`, `POST /city/save`, `PUT /city/update/{id}`, `DELETE /city/delete/{id}` |
| Países | `countryServices/countryService.js` | `GET /country/all`, `POST /country/save`, `DELETE /country/delete/{id}` |
| Departamentos | `departmentServices/departmentService.js` | `GET /department/all`, `POST /department/save`, `DELETE /department/delete/{id}` |
| Features | `featureServices/featureService.js` | `GET /feature/all`, `GET /feature/{id}`, `POST /feature`, `PUT /feature/{id}`, `DELETE /feature/{id}` |
| Usuarios | `userServices/userService.js` | `GET /users/all`, `GET /profile/all`, `POST /auth/register`, `PUT /users/{id}`, `DELETE /users/{id}` |
| Perfiles | `profileServices/ProfileServices.js` | `GET /profiles/{id}/modules`, `GET /profile/all`, `POST /profile/save`, `PUT /profile/{id}`, `PATCH .../entry-allowed`, `PATCH .../actions/{code}`, `POST/DELETE /PermissionProMod/...` |
| Permisos | `permissionsPage/permissionsPageService.js` | `GET /profiles/{id}/modules`, `PATCH /PermissionProModPer/.../actions/{code}` |
| Favoritos | `favoriteServices/favoriteService.js` | `GET /favorites?page=&size=`, `GET /favorites/ids`, `PUT /favorites/{hotSec}`, `DELETE /favorites/{hotSec}` (requieren sesión) |
| Reseñas | `reviewServices/reviewService.js` | `GET /reviews/hotel/{hotSec}?page=&size=`, `GET /reviews/hotel/{hotSec}/mine`, `PUT /reviews/hotel/{hotSec}` (`{ stars, comment }`) |

> El detalle completo (método, path, body y respuesta) de cada endpoint está en [API.md](https://github.com/LethalCode23/SweetNestApp/blob/main/API.md) del backend. Este documento solo mapea qué service consume qué.

## Configuración — `src/Environments/Environment.js`

| Variable | Valor dev | Uso |
| :--- | :--- | :--- |
| `API_URL` | `http://localhost:8080/api` | Base de `api.js` (todas las peticiones REST). |
| `API_URL_IMG` | `http://localhost:8080` | Carga de imágenes de hoteles (URLs absolutas de imagen). |

## Estilos

El sistema de diseño del panel admin está en [`DESIGN.md`](../DESIGN.md): tokens `--sn-*` en `src/styles/tokens.css`,
botones/badges/campos (`sn-btn*`, `sn-badge*`, `sn-input`, `sn-select`) en `src/styles/admin-kit.css` y primitivos en `src/components/ui/`.
El tema oscuro viejo (`ui-palette.md`, `.dark`, `--shell-*`) se retiró el 2026-11-16.

## Convenciones del repositorio

| Convención | Detalle |
| :--- | :--- |
| Documentos | Español, tablas Markdown, checklists con `- [ ]`. |
| Nombre de archivo CSS Module | PascalCase, coincidente con el componente. |
| Verificación | `npm run build` + `npm run lint`. Baseline de lint: 10 problemas preexistentes (2026-11-16; ver DT-014). |
