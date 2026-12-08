import { createElement as h } from "react";
import { StatusBadge } from "../ui/StatusBadge/StatusBadge";
import { formatCOP } from "../../constants/listingData";

// Archivo .js (sin JSX) a propósito: solo exporta helpers y la regla
// react-refresh/only-export-components no admite eso en un .jsx.

/** Estados de reserva del backend → texto y tono del badge. */
export const RESERVATION_STATUS = {
  PENDING: { label: "Pendiente", tone: "warning" },
  CONFIRMED: { label: "Confirmada", tone: "success" },
  CANCELLED: { label: "Cancelada", tone: "neutral" },
  COMPLETED: { label: "Finalizada", tone: "info" },
};

export const STATUS_OPTIONS = Object.entries(RESERVATION_STATUS).map(([value, s]) => ({ value, label: s.label }));

const statusBadge = (status) => {
  const s = RESERVATION_STATUS[status] ?? { label: status, tone: "neutral" };
  return h(StatusBadge, { tone: s.tone, dot: true }, s.label);
};

const dateFmt = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

/** "2026-12-10" → "10 dic 2026" (sin corrimiento de zona: se arma la fecha local). */
export const formatDate = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = String(iso).split("-").map(Number);
  return dateFmt.format(new Date(y, m - 1, d));
};

const timeFmt = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit" });

/** "15:30" → "3:30 p. m." */
export const formatTime = (hhmm) => {
  if (!hhmm) return "";
  const [hh, mm] = String(hhmm).split(":").map(Number);
  return timeFmt.format(new Date(2000, 0, 1, hh, mm));
};

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

export const formatStay = (r) =>
  `${formatDate(r.checkIn)} → ${formatDate(r.checkOut)} · ${r.nights} ${r.nights === 1 ? "noche" : "noches"}`;

const dateTimeFmt = new Intl.DateTimeFormat("es-CO", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
});

/** "2026-12-08T15:30:12.123" → "8 dic 2026, 3:30 p. m." (hora local del servidor, sin zona). */
export const formatDateTime = (isoDateTime) => {
  if (!isoDateTime) return "—";
  const [date, time = "00:00"] = String(isoDateTime).split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return dateTimeFmt.format(new Date(y, m - 1, d, hh, mm));
};

// Fecha local de hoy en ISO ("YYYY-MM-DD"), para comparar como texto con checkIn/checkOut
const todayIso = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Momento de la estadía respecto de hoy: "upcoming" | "current" | "past" (el día de salida ya cuenta como pasada). */
export const stayMoment = (r, today = todayIso()) => {
  if (r.checkOut <= today) return "past";
  if (r.checkIn <= today) return "current";
  return "upcoming";
};

const MOMENT_LABEL = { upcoming: "Próxima", current: "En curso", past: "Finalizada" };

export const MOMENT_OPTIONS = [
  { value: "upcoming", label: "Próximas" },
  { value: "current", label: "En curso" },
  { value: "past", label: "Anteriores" },
];

/** Columnas comunes de "Mis reservas" y "Reservas recibidas" (ui = catalog.module.css). */
export const baseColumns = (ui) => [
  {
    key: "hotName",
    header: "Alojamiento",
    sortable: true,
    render: (r) =>
      h("span", { className: ui.stack },
        h("span", { className: ui.name }, r.hotName),
        r.unitName && r.unitName !== r.hotName ? h("span", { className: ui.stackSub }, r.unitName) : null),
  },
  {
    key: "checkIn",
    header: "Estadía",
    sortable: true,
    render: (r) =>
      h("span", { className: ui.stack },
        h("span", { className: ui.muted }, formatStay(r)),
        // En una cancelada el momento no aporta: el estado ya lo dice
        r.status !== "CANCELLED" ? h("span", { className: ui.stackSub }, MOMENT_LABEL[stayMoment(r)]) : null),
  },
  {
    key: "createdAt",
    header: "Reservada el",
    sortable: true,
    render: (r) => h("span", { className: ui.muted }, formatDateTime(r.createdAt)),
  },
  {
    key: "guests",
    header: "Huéspedes",
    numeric: true,
    render: (r) => r.guests,
  },
  {
    // Datos no obligatorios del formulario de reserva (hora de llegada y comentarios)
    key: "comments",
    header: "Notas",
    render: (r) => {
      if (!r.arrivalTime && !r.comments) return h("span", { className: ui.muted }, "—");
      return h("span", { className: ui.stack },
        r.arrivalTime ? h("span", null, `Llega ${formatTime(r.arrivalTime)}`) : null,
        r.comments
          ? h("span", { className: ui.stackSub, title: r.comments }, truncate(r.comments, 60))
          : null);
    },
  },
  {
    key: "totalPrice",
    header: "Total",
    sortable: true,
    numeric: true,
    render: (r) => formatCOP(r.totalPrice),
  },
  {
    key: "status",
    header: "Estado",
    sortable: true,
    render: (r) => statusBadge(r.status),
  },
];
