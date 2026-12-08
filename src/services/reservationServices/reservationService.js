import api from "../api";

// Controlador: ReservationController (ApiResponse → los datos están en .data).
// El usuario sale del token: nunca se manda en el body.
// Errores: 409/1011 unidad ocupada · 400/1013 huéspedes > capacidad · 400/1014 rango inválido · 400/1015 fecha pasada.
export const createReservation = async ({ unitId, checkIn, checkOut, guests }) => {
  const res = await api.post(`/reservations`, { unitId, checkIn, checkOut, guests });
  // { resSec, unitId, unitName, hotSec, hotName, checkIn, checkOut, nights, guests,
  //   pricePerNight, totalPrice, status: "CONFIRMED" | "PENDING", createdAt }
  return res.data.data;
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
