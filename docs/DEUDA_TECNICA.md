# Deuda técnica — SweetNestUI

Bugs, atajos y pendientes conocidos. **Nunca se borran filas:** cuando una se resuelve, se mueve a
**Resueltas** con fecha, solución y referencia. La historia de cómo se llegó a cada cosa está en
[`BITACORA.md`](./BITACORA.md); las reglas estables, en [`CLAUDE.md`](../CLAUDE.md).

- **Prioridad:** 🔴 rompe una función · 🟠 riesgo o workaround activo · 🟡 limpieza / mejora
- **Origen:** `front` · `back` (bug del backend detectado desde el front; si hace falta se replica en `SweetNestApp/docs/`)
- **IDs:** `DT-001`, `DT-002`… correlativos. No se reutilizan y una deuda resuelta conserva su ID.

## Cómo se usa

1. Encuentras un bug, un atajo o algo pendiente → agrega una fila en **Abiertas** con el siguiente ID libre.
2. Lo resuelves → mueve la fila a **Resueltas** (con la fecha, cómo se resolvió y la referencia a la bitácora o al commit).
3. Si un workaround del código depende de una deuda, el comentario del código cita su ID (`// DT-001`).

---

## Abiertas

| ID | Prio | Origen | Área | Problema | Dónde | Workaround / siguiente paso | Detectado |
|---|---|---|---|---|---|---|---|
| DT-002 | 🟡 | back | Características | `POST /feature` responde `feaSec: null` aunque el registro sí se crea | `SweetNestApp` `FeatureController`/service | Devolver la entidad persistida | 2026-10-31 |
| DT-004 | 🟡 | front | Hoteles | Las imágenes nuevas se suben con prioridad `1, 2…` sin importar las existentes, así que pueden duplicar la prioridad de una ya guardada | `HotelForm.jsx` (`uploadHotelImage(hotSec, i + 1, …)`) | Prioridad = cantidad existente + i + 1 | 2026-10-31 |
| DT-005 | 🟠 | front | Permisos | La ruta `type-hotels` exige el submódulo `"Hoteles"`, pero los botones usan `MODULES.HOTEL_TYPES` (`"Tipos"`) | `App.jsx`, `constants/modules.js` | Confirmar el nombre real del submódulo en el backend y unificar | 2026-10-31 |
| DT-006 | 🟠 | front | Permisos | El botón **Permisos** de Usuarios no chequea permiso, y la ruta `/dashboard/profiles/:profileId/permissions` solo pide sesión | `UsersPage.jsx`, `App.jsx` | Agregar `requiredSubModule` a la ruta y chequeo de acción al botón | 2026-10-31 |
| DT-007 | 🟡 | back | Hoteles | `GET /hotel/all` no filtra por nombre: el admin pide `size=1000` y busca en el cliente. No escala si el catálogo crece mucho | `HotelsPage.jsx` (`FETCH_SIZE`) | Filtro por nombre en el backend y `DataTable` en modo servidor (`pagination`) | 2026-10-31 |
| DT-008 | 🟡 | back | Búsqueda | `findByHotel` recibe `checkIn`/`checkOut` pero los ignora: falta la búsqueda por disponibilidad | `hotelService.findByHotel` | Plan de reservas del backend, Fase 4 | 2026-10-31 |
| DT-009 | 🟡 | back | Hoteles | Mandar `hostId` vacío en el update no desasigna al anfitrión (`null` = no cambia) | `SweetNestApp` `HotelService.update()` | Pendiente del backend (Fase 2A) | 2026-10-25 |
| DT-010 | 🟡 | back | Docs | `API.md` del backend no documenta los endpoints de la Fase 1 (tipos, unidades, reservas) | `SweetNestApp/API.md` | Documentarlos | 2026-10-25 |
| DT-011 | 🟡 | front | Rutas | `/dashboard` no tiene ruta `index`: entrar ahí muestra el panel con el contenido vacío | `App.jsx` | Ruta index con un resumen o redirección al primer submódulo permitido | 2026-10-04 |
| DT-014 | 🟡 | front | Calidad | Baseline de lint: 13 problemas (2026-10-31) → **10** (2026-11-16, al borrar código muerto). Variables sin usar en `LoginPage`, `HotelSearchPage`, `AuthContext`, `NavBarComponent`; dependencias de efectos | varios | Bajarlo a 0 de a poco; nunca subirlo | 2026-10-31 |
| DT-015 | 🟡 | front | Limpieza | `console.log` que quedaron en services (payload, archivo de imagen, id de usuario) | `hotelService.js` (create/update, `uploadHotelImage`), `userService.deleteUser` | Quitarlos | 2026-10-31 |
| DT-016 | 🟡 | front | Config | `BASE_URL` de `Js/constants.js` duplica `Environment.API_URL_IMG` | `HotelCard.jsx`, `HotelForm.jsx` | Usar solo `Environment` | 2026-10-31 |
| DT-017 | 🟡 | front | Permisos | Características acepta el nombre viejo de submódulo `"Features"` como respaldo | `FeatureComponent.jsx`, `FeatureForm.jsx` | Quitarlo cuando se confirme que el backend solo usa `"Características"` | 2026-10-31 |
| DT-038 | 🟠 | front | Sesión | Tras el login, el admin va a `/admin`, ruta que no existe en `App.jsx` → cae en `NotFoundPage` (solo si no venía de otra página con `state.from`) | `pages/Auth/LoginPage.jsx` | Redirigir a `/dashboard` | 2026-11-03 |
| DT-039 | 🟡 | front + back | Permisos | El submódulo **"Mis favoritos"** (módulo "Mi Cuenta") solo se siembra en `DataInitializer` para los perfiles Administrador y Usuario. Los perfiles creados desde el panel no lo reciben, así que sus usuarios no ven la sección. Objetivo: todo usuario logueado accede | `SweetNestApp` `config/DataInitializer.java`, `App.jsx` (`requiredSubModule`) | Hoy: asignarlo a mano en Permisos. Siguiente paso: que el backend lo asigne al crear un perfil, o tratarlo como submódulo "base" de todo perfil | 2026-11-04 |
| DT-040 | 🟡 | front + back | Compartir | Al compartir un hotel, las redes no muestran vista previa con imagen: la SPA no da etiquetas Open Graph por ruta (`/hoteles/:id`) y en local la URL es `localhost` (no pública) | `components/HotelDetail/ShareModal.jsx`, `index.html` | El modal muestra la vista previa igual. Siguiente paso: prerender/SSR o un endpoint del backend que sirva meta tags OG por hotel | 2026-11-04 |
| DT-041 | 🟡 | front | Limpieza | Navbar público: `isDark`/`setIsDark` se leen de `localStorage` pero nunca se aplican (nadie pone `body.dark`), así que las reglas `body.dark …` de `NavBarComponent.css` no se usan | `components/layout/Navbar/NavBarComponent.jsx` + `.css` | Decidir si el sitio público tiene modo oscuro: conectarlo o borrar el estado y las reglas | 2026-11-16 |
| DT-043 | 🟡 | back | Perfiles | `DELETE /api/profile/{id}` no revisa si el perfil tiene usuarios: falla con **500** por la FK. El panel no ofrece eliminar (se inactiva) | `SweetNestApp` `ProfileService.delete` | Si hay usuarios → `409/1017`, como en el resto de catálogos | 2026-11-16 |
| DT-045 | 🟡 | back | Búsqueda | La búsqueda por fechas (`HotelSpecification`, filtro `checkIn/checkOut`) solo descarta reservas `CANCELLED`; según la regla de negocio 4, `COMPLETED` tampoco ocupa unidad, así que una reserva `COMPLETED` que cruce el rango esconde el hotel | `SweetNestApp` `specification/HotelSpecification.java` | Filtrar por `resStatus IN (PENDING, CONFIRMED)`, igual que `existsOverlap` | 2026-12-08 |
| DT-046 | 🟡 | front + back | Perfil | "Mi perfil" (`/dashboard/userProfile`) es solo lectura: el usuario no puede corregir nombre, apellido ni correo. La revisión de reserva (HU #31) enlaza ahí como "Ver mi perfil completo" | `pages/UserProfilePage.jsx` | Agregar edición de datos propios (endpoint del backend para el usuario del token) | 2026-12-08 |
| DT-047 | 🟡 | back | Historial | `reservation_history` crece sin límite: no hay una regla de retención (cuánto tiempo se guarda la bitácora de reservas) ni un proceso de purga | `SweetNestApp` `entity/ReservationHistory`, `ReservationHistoryRepository` | Decidir el plazo (p. ej. N años desde `rhiAt`) y crear la purga programada. Ya existe un índice en `rhiAt` y `deleteByReservationResSecIn` como base | 2026-12-08 |
| DT-048 | 🟡 | front | Navegación | El footer enlaza a `/ofertas`, que no existe → `NotFoundPage` | `components/layout/Footer/FooterComponent.jsx` | Quitar el enlace o crear la página de ofertas | 2026-12-08 |

---

## Resueltas

| ID | Origen | Problema | Solución | Resuelto | Ref. |
|---|---|---|---|---|---|
| DT-036 | front + back | Con un token inválido o vencido en `localStorage`, `api.js` lo enviaba igual y el backend fallaba incluso en endpoints públicos (`findByHotel`, `suggestions`) | Back: `JwtAuthenticationFilter` captura `JwtException`/`IllegalArgumentException`/`UsernameNotFoundException`, limpia el contexto y deja continuar la cadena (`permitAll` responde 200; rutas protegidas responden 401/1022). Front: interceptor de respuesta en `api.js` limpia la sesión ante un 401 y reintenta los GET sin token; `hotelService.js` unifica todo en `api` | 2026-12-01 | BITACORA · Sprint III Fase 5 |
| DT-001 | back | `POST /hotel/save` respondía 500 si traía `featureIds` (features armadas como entidades detached + cascade PERSIST). El form creaba el hotel sin características y las aplicaba con un `PUT` | `HotelService` carga las features con `featureRepository.findAllById` (404 si falta alguna) y `Hotel.features` ya no tiene cascade. `HotelForm.jsx` hace un solo POST | 2026-12-01 | BITACORA · Sprint III Fase 3 |
| DT-003 | back | Quitar una imagen guardada solo la ocultaba en el form. El endpoint `DELETE /api/hotel-images/delete/{id}` existía, pero no borraba el archivo físico y el front no lo llamaba | El backend borra la fila y el archivo (después del commit), y también los archivos al borrar un hotel. `HotelForm.jsx` llama a `deleteHotelImage` al guardar | 2026-12-01 | BITACORA · Sprint III Fase 3 |
| DT-042 | back | `api/profile` solo pedía sesión: cualquier usuario logueado podía crear o editar perfiles (y permisos) por API | `/api/profile/**`, `/api/users/**` y los endpoints de permisos ahora exigen la authority `Administrador` (403/1018). La protección contra el autobloqueo de un admin sigue solo en el front | 2026-12-01 | BITACORA back · Sprint III Fase 1 |
| DT-037 | back | El calendario del detalle solo bloquea los días sin **ninguna** unidad libre: en hoteles con varias unidades, un rango podía pasar sin que **una misma** unidad estuviera libre todas las noches | El backend valida el cruce al crear (`409/1011`, Fase 2B) y el `BookingCard` solo ofrece las unidades libres del rango (`/hotel-unit/hotel/{id}/available`). Queda opcional: recargar más allá de 6 meses con `onMonthChange` | 2026-11-16 | BITACORA · Bloque D |
| DT-012 | front | Perfiles, Permisos y Mi perfil seguían con el tema oscuro viejo (`.dark`, `--shell-*`, `docs/ui-palette.md`) | Rediseñados con `DESIGN.md`; se borraron `.dark`, `--shell-*` y `ui-palette.md` | 2026-11-16 | BITACORA · Rediseño Fase 5 |
| DT-013 | front | Código muerto: `HotelAdminCard.jsx` + `.css` y `HotelsCrudList.css` | Borrados | 2026-11-16 | BITACORA · Rediseño Fase 5 |
| DT-044 | front + back | Perfiles mostraba datos falsos (`MOCK_PROFILES`) y el backend no podía crear perfiles: `ProfileDto.proId` era `long` (500 al parsear sin id), `save` no guardaba `isDefault` y `update` ignoraba `isDefault`/`hasControlAccess` | Front con `GET /profile/all` + crear/editar. Back: `Long proId`, `save`/`update` con los 4 campos y un solo perfil por defecto (`ProfilesTests`) | 2026-11-16 | BITACORA · Rediseño Fase 5 |
| DT-018 | front | Hoteles: el panel solo mostraba los **primeros 10** (`/hotel/all` pagina en el servidor y no se mandaba `size`) | `getHotels(page, size)` y el admin pide `size=1000` (ver DT-007) | 2026-10-31 | BITACORA · Fase 3 |
| DT-019 | front | Hoteles: la búsqueda por ciudad usaba `city.citName`, que la API no manda (es `hotCitName`) | Búsqueda por `hotCitName` en el `DataTable` | 2026-10-31 | BITACORA · Fase 3 |
| DT-020 | front | Hoteles: la miniatura se rompía con `hotelImagesUrl=[]` y le anteponía la URL del backend a la imagen de reemplazo externa | `hotelImagesUrl?.[0]?.hotImgUrl` + ícono de reemplazo propio | 2026-10-31 | BITACORA · Fase 3 |
| DT-021 | front | Hoteles: si el fetch fallaba, la página quedaba cargando para siempre | `try/catch` + estado de error con "Reintentar" | 2026-10-31 | BITACORA · Fase 3 |
| DT-022 | front | Hoteles: **crear siempre fallaba** con `404/1008` porque el form no enviaba `typeId` | Selector de tipo (requerido) en `HotelForm` | 2026-10-31 | BITACORA · Fase 4 |
| DT-023 | front | Ciudades: se mostraba **el número** del departamento (la API solo trae `citDepSec`) | Se cruza con `/department/all`; se agregan las columnas Departamento y País | 2026-10-31 | BITACORA · Fase 3 |
| DT-024 | front | Ciudades: al editar no se precargaba el departamento | `CityForm` lee `citDepSec` | 2026-10-31 | BITACORA · Fases 3–4 |
| DT-025 | front | Ciudades: si el guardado fallaba no había `try/catch` ni aviso (promesa rechazada sin manejar) | `FormDrawer` muestra el error del backend | 2026-10-31 | BITACORA · Fase 4 |
| DT-026 | front | Departamentos: al editar no se precargaba el país (el form no leía `countryResponseDto`) | `DepartmentForm` lee `countryResponseDto.paiSec` | 2026-10-31 | BITACORA · Fases 3–4 |
| DT-027 | front | Departamentos: un país sin elegir se enviaba como `Number(null)` = `0` | País requerido, con validación inline | 2026-10-31 | BITACORA · Fase 4 |
| DT-028 | front | Características: **todas salían "Activo"** (se leía `feaState`; la API usa `feaEst`) | La tabla lee `feaEst` | 2026-10-31 | BITACORA · Fase 3 |
| DT-029 | front | Características: el form quedaba siempre abierto y "Nueva característica" nunca aparecía | Abre y cierra como en los demás catálogos | 2026-10-31 | BITACORA · Fase 3 |
| DT-030 | front | Características: **el estado nunca se guardaba** (el form enviaba `feaState`; el backend lee `feaEst`) | `FeatureForm` envía y lee `feaEst`. Verificado contra la API | 2026-10-31 | BITACORA · Fase 4 |
| DT-031 | front | Categorías: `sort` sin validar que la respuesta fuera un array | `unwrapList` | 2026-10-31 | BITACORA · Fase 3 |
| DT-032 | front | Usuarios: si el borrado fallaba, el modal quedaba abierto sin ningún mensaje | `useConfirmDelete` + `ConfirmDialog` con el error | 2026-10-31 | BITACORA · Fase 3 |
| DT-033 | front | Usuarios: estadísticas engañosas ("Admins" = `proId === 1`; "Activos" = estado del perfil) | Se quitaron | 2026-10-31 | BITACORA · Fase 3 |
| DT-034 | front | Todos los catálogos: borrado con `confirm()` y errores con `alert()` | `ConfirmDialog` (409 con un mensaje claro) y validación inline | 2026-10-31 | BITACORA · Fases 2–4 |
| DT-035 | front | Forms: copiaban `initial` al estado dentro de un `useEffect`, así que se reseteaban cada vez que el padre se volvía a renderizar | El estado se inicializa al montar y el padre usa `key` por registro | 2026-10-31 | BITACORA · Fase 4 |
