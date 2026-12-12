# Feature (frontend): búsqueda por disponibilidad y reservas

Fase 6 del plan madre del backend
(`../../SweetNestApp/docs/planes/en-curso/reservas.md` desde la raíz del repo, sección 6 — Fase 6), bajada al cliente.
Las reglas de negocio no se repiten acá: están en `CLAUDE.md` (de este repo y del backend).

## Estado

| Bloque | Estado | Contenido | Depende del backend |
|---|---|---|---|
| A | ⏳ en curso | CRUD de tipos de alojamiento + filtro de fechas en la búsqueda | Fase 1 ✅ |
| B | ⏳ | Formulario de hotel con `typeId` ✅, `hotConfirmReq` ✅ y marca `host` ✅. Falta el selector de anfitrión (`hostId`) | Fase 1 ✅ · Fase 2A ✅ |
| C | ⬜ | Bloque de búsqueda del home | Fase 4 ⬜ |
| D | ✅ 2026-12-09 (falta revisión visual) | Reservar desde el `BookingCard`: unidades libres, huéspedes, precio real, login y regreso; datos opcionales, página de confirmación y aviso de correo | Fase 2B ✅ · Fase 5 (unidades libres) ✅ |
| E | ✅ 2026-12-08 (falta vista admin) | Mis reservas con cancelar e historial, bandeja del anfitrión con confirmar | Fase 1 ✅ · Fase 2A ✅ |

Detalle de lo hecho en cada bloque → `docs/BITACORA.md`.

---

## Bloque A — Tipos de alojamiento + fechas en la búsqueda

- [x] `typeHotelService.js` contra `/api/hotel-types` (desenvuelve `ApiResponse`)
- [x] Módulo `TypesHotel/` (listado, card, form) en `/dashboard/type-hotels`
- [x] `MODULES.HOTEL_TYPES` + icono en el sidebar
- [x] Filtro de rango de fechas en `HotelFilters` → `findByHotel` envía `checkIn`/`checkOut`
- [ ] Unificar el submódulo de la ruta (`"Hoteles"`) con el de las acciones (`"Tipos"`) según el backend (DT-005)
- [x] Manejar `409/1017` al borrar un tipo con hoteles (mensaje claro): `ConfirmDialog`, rediseño Fase 2
- [ ] `npm run build` + `npm run lint` sin subir el baseline
- [ ] Commit + entrada en la bitácora

## Bloque B — Formulario de hotel

- [x] Selector de tipo poblado con `getActives()`; `typeId` obligatorio al crear (2026-10-31, rediseño Fase 4)
- [x] Toggle `hotConfirmReq` (`'S'` requiere confirmación / `'N'` inmediata): `Switch` en `HotelForm` (Sprint III Fase 4)
- [ ] Selector de anfitrión (`hostId`) solo con usuarios `host='S'`; mostrar `409/1020`
- [x] Editar hotel precarga `typeId` y `confirmReq`; `hostId` se conserva al guardar (el form no lo edita)
- [x] Marca `host` editable en Usuarios solo para admin (`403/1018` si no): columna `host` en `UsersPage`

## Bloque C — Búsqueda del home

- [ ] Bloque con título visible y párrafo descriptivo
- [x] Destino con autocompletado: `DestinationAutocomplete` en el home y en `/hoteles` (2026-10-31). El backend
      implementó `GET /api/hotel/suggestions?q=` (ciudades + hoteles, máx. 10), no `/cities/suggestions`
- [ ] Calendario doble para el rango de fechas (`@mui/x-date-pickers` + `dayjs` ya adoptados en el detalle, 2026-11-01)
- [ ] Botón "Realizar búsqueda" → resultados
- [ ] Al mostrar resultados se mantienen categorías y recomendaciones del home
- [ ] Funciona sin sesión (token vencido no debe romper la búsqueda)

## Bloque D — Detalle y reserva

- [x] Calendario del detalle bloquea fechas ocupadas (`GET /hotel/{id}/unavailable-dates`, 2026-11-01; límites en DT-037)
- [x] Fechas ocupadas distinguibles en el calendario: tachadas en rojo + leyenda (2026-11-01)
- [x] Unidades: todas al cargar ("desde $X"); con rango, solo las libres (`GET /hotel-unit/hotel/{id}/available`) (2026-11-16)
- [x] Selección de unidad (radios si hay más de una libre; si hay una, se elige sola) + stepper de huéspedes hasta la capacidad
- [x] Confirmación en el card con unidad, fechas, noches y el total que devuelve el backend (CONFIRMED / PENDING)
- [x] Sin sesión → borrador en `sessionStorage` (`sn.pendingBooking.{hotSec}`), login y regreso con todo elegido
- [x] Mensajes para `1011` (recarga la disponibilidad), `1013`, `1014`, `1015`
- [x] Precio real (`uniPrice` × noches); se quitaron los valores falsos de `listingData` (descuento, limpieza, servicio)
- [x] HU #30 validación de fechas y HU #31 revisión de detalles antes de reservar (2026-12-08)
- [x] Datos opcionales (hora de llegada, comentarios) y página `/reservas/:id/confirmacion` (2026-12-08)
- [x] Aviso "Te enviamos un correo…" en la confirmación; el correo lo envía el backend (2026-12-09)
- [ ] Revisión visual en el navegador (ver BITACORA 2026-11-16)

## Bloque E — Gestión de reservas

- [x] "Mis reservas" (`GET /api/reservations/me?status=`) con cancelar (`PATCH /{id}/cancel`) e historial (2026-12-08)
- [x] Bandeja del anfitrión (`GET /api/reservations/incoming`) con confirmar
- [ ] Vista admin (`GET /api/reservations?status=`) con confirmar / cancelar
- [x] Rutas + submódulos en `App.jsx` / `modules.js` y en `docs/ARQUITECTURA.md`

---

## Fuera de alcance

Igual que el plan madre: varias unidades por reserva, bloqueo manual de fechas, tarifas por
temporada, pagos, reseñas.
