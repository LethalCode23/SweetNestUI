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

export const formatStay = (r) =>
  `${formatDate(r.checkIn)} → ${formatDate(r.checkOut)} · ${r.nights} ${r.nights === 1 ? "noche" : "noches"}`;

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
    render: (r) => h("span", { className: ui.muted }, formatStay(r)),
  },
  {
    key: "guests",
    header: "Huéspedes",
    numeric: true,
    render: (r) => r.guests,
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
