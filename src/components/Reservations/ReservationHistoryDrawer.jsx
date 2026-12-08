import { useEffect, useState } from "react";
import { CalendarPlus, CheckCircle2, XCircle, Flag } from "lucide-react";
import { getReservationHistory } from "../../services/reservationServices/reservationService";
import { FormDrawer } from "../ui/FormDrawer/FormDrawer";
import { apiErrorMessage } from "../../Utils/apiError";
import { formatCOP } from "../../constants/listingData";
import { formatDate, formatDateTime } from "./reservationFormat";
import styles from "./ReservationHistoryDrawer.module.css";

const EVENT = {
  CREATED: { label: "Reserva creada", icon: CalendarPlus, tone: "info" },
  CONFIRMED: { label: "Reserva confirmada", icon: CheckCircle2, tone: "success" },
  CANCELLED: { label: "Reserva cancelada", icon: XCircle, tone: "danger" },
  COMPLETED: { label: "Estadía finalizada", icon: Flag, tone: "neutral" },
};

/** Quién hizo el cambio, visto desde quien mira (viewer: "guest" en Mis reservas, "host" en Reservas recibidas). */
const actorText = (e, viewer) => {
  switch (e.actorRole) {
    case "GUEST":
      return viewer === "guest" ? "Por ti" : `Por el huésped${e.actorName ? ` (${e.actorName})` : ""}`;
    case "HOST":
      return viewer === "host" ? "Por ti" : "Por el anfitrión";
    case "ADMIN":
      return "Por la administración de SweetNest";
    default:
      return "Registrado por el sistema";
  }
};

/**
 * Línea de tiempo de una reserva (GET /reservations/{id}/history). Solo lectura:
 * usa FormDrawer sin botón de guardar. Cada evento muestra la copia de los datos de ese momento.
 */
export default function ReservationHistoryDrawer({ reservation, viewer = "guest", onClose }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getReservationHistory(reservation.resSec, { signal: controller.signal })
      .then(setEvents)
      .catch((err) => {
        if (!controller.signal.aborted) setError(apiErrorMessage(err));
      });
    return () => controller.abort();
  }, [reservation.resSec, reloadKey]);

  const retry = () => {
    setError(null);
    setEvents(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <FormDrawer
      title={`Historial de la reserva #${reservation.resSec}`}
      description={`${reservation.hotName} · ${formatDate(reservation.checkIn)} → ${formatDate(reservation.checkOut)}`}
      canSubmit={false}
      cancelLabel="Cerrar"
      onClose={onClose}
    >
      {error ? (
        <div className={styles.state} role="alert">
          <p>{error}</p>
          <button type="button" className="sn-btn sn-btn--secondary" onClick={retry}>Reintentar</button>
        </div>
      ) : events === null ? (
        <p className={styles.state} role="status">Cargando historial…</p>
      ) : events.length === 0 ? (
        <p className={styles.state}>Esta reserva todavía no tiene eventos registrados.</p>
      ) : (
        <ol className={styles.timeline}>
          {events.map((e) => {
            const meta = EVENT[e.event] ?? { label: e.event, icon: Flag, tone: "neutral" };
            const Icon = meta.icon;
            return (
              <li key={e.id} className={`${styles.item} ${styles[meta.tone]}`}>
                <span className={styles.dot} aria-hidden="true">
                  <Icon size={14} />
                </span>
                <div className={styles.content}>
                  <p className={styles.label}>{meta.label}</p>
                  <p className={styles.meta}>
                    <time dateTime={e.at}>{formatDateTime(e.at)}</time>
                    <span> · {actorText(e, viewer)}</span>
                  </p>
                  {e.event === "CREATED" && (
                    <p className={styles.snapshot}>
                      {e.unitName && e.unitName !== e.hotName ? `${e.unitName}, ` : ""}
                      {e.guests} {e.guests === 1 ? "huésped" : "huéspedes"} · total {formatCOP(e.totalPrice)}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </FormDrawer>
  );
}
