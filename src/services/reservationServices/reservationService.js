import api from "../api";

// Controlador: ReservationController (ApiResponse → los datos están en .data).
// El usuario sale del token: nunca se manda en el body.
// Errores: 409/1011 unidad ocupada · 400/1013 huéspedes > capacidad · 400/1014 rango inválido · 400/1015 fecha pasada
// · 404/1009 unidad no existe · 409/1016 unidad u hotel inactivo · 400/1001 validación (p. ej. comentario > 500).
// Opcionales: arrivalTime ("HH:mm") y comments (≤ 500); solo se mandan si tienen valor.
export const createReservation = async ({ unitId, checkIn, checkOut, guests, arrivalTime, comments }) => {
  const body = { unitId, checkIn, checkOut, guests };
  if (arrivalTime) body.arrivalTime = arrivalTime;
  if (comments?.trim()) body.comments = comments.trim();
  const res = await api.post(`/reservations`, body);
  // { resSec, unitId, unitName, hotSec, hotName, userEmail, checkIn, checkOut, nights, guests,
  //   pricePerNight, totalPrice, status: "CONFIRMED" | "PENDING", createdAt, arrivalTime, comments }
  return res.data.data;
};

// Una reserva (dueño, anfitrión del hotel o admin). 403/1018 si no es suya · 404/1010 si no existe.
export const getReservationById = async (resSec, { signal } = {}) => {
  const res = await api.get(`/reservations/${resSec}`, { signal });
  return res.data.data;
};

// Bitácora de una reserva (dueño, anfitrión del hotel o admin), del evento más viejo al más nuevo:
// [{ id, event: CREATED|CONFIRMED|CANCELLED|COMPLETED, status, at, actorRole: GUEST|HOST|ADMIN|SYSTEM, actorName,
//    hotName, unitName, checkIn, checkOut, guests, totalPrice }]. 403/1018 si no es suya · 404/1010 si no existe.
export const getReservationHistory = async (resSec, { signal } = {}) => {
  const res = await api.get(`/reservations/${resSec}/history`, { signal });
  return res.data.data ?? [];
};

// Sprint III · Fase 4. Las listas vienen paginadas (Page de Spring dentro de ApiResponse):
// se pide una página grande y el DataTable pagina en el cliente.
const LIST_SIZE = 200;

// Reservas del usuario del token. status opcional: PENDING | CONFIRMED | CANCELLED | COMPLETED.
export const getMyReservations = async ({ status } = {}) => {
  const res = await api.get(`/reservations/me`, { params: { status, page: 0, size: LIST_SIZE } });
  return res.data.data?.content ?? [];
};

// Bandeja del anfitrión: reservas de los hoteles cuyo anfitrión es el usuario del token
// (si no es anfitrión de ningún hotel → lista vacía).
export const getIncomingReservations = async ({ status } = {}) => {
  const res = await api.get(`/reservations/incoming`, { params: { status, page: 0, size: LIST_SIZE } });
  return res.data.data?.content ?? [];
};

// Admin o anfitrión del hotel. 409/1012 si no está PENDING · 403/1018 si no es su hotel.
export const confirmReservation = async (resSec) => {
  const res = await api.patch(`/reservations/${resSec}/confirm`);
  return res.data.data;
};

// Dueño de la reserva o admin. 409/1012 si no está PENDING ni CONFIRMED.
export const cancelReservation = async (resSec) => {
  const res = await api.patch(`/reservations/${resSec}/cancel`);
  return res.data.data;
};
