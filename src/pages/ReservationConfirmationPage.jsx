import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Clock } from "lucide-react";
import { getReservationById } from "../services/reservationServices/reservationService";
import { useAuth } from "../context/AuthContext";
import { formatCOP } from "../constants/listingData";
import { formatTime } from "../components/Reservations/reservationFormat";
import styles from "./ReservationConfirmationPage.module.css";

// "2026-12-10" → partes de fecha locales (sin corrimiento de zona)
const toDate = (iso) => {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayMonth = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const weekdayYear = new Intl.DateTimeFormat("es-CO", { weekday: "long", year: "numeric" });


const STATUS_COPY = {
  CONFIRMED: {
    title: "Tu reserva está confirmada",
    text: "Ya tienes la unidad apartada para estas fechas. Puedes ver o cancelar la reserva desde «Mis reservas».",
    stamp: "Confirmada",
    Icon: CheckCircle2,
  },
  PENDING: {
    title: "Enviamos tu solicitud al anfitrión",
    text: "La reserva queda registrada y apartada mientras el anfitrión la confirma. Verás el cambio de estado en «Mis reservas».",
    stamp: "Pendiente",
    Icon: Clock,
  },
};

const ERROR_COPY = {
  403: "Esta reserva pertenece a otra cuenta. Inicia sesión con la cuenta con la que reservaste.",
  404: "No encontramos esta reserva. Revisa el número o búscala en «Mis reservas».",
};

const StayDate = ({ label, iso }) => {
  const date = toDate(iso);
  return (
    <div className={styles.stayDate}>
      <span className={styles.stayLabel}>{label}</span>
      <time className={styles.stayDay} dateTime={iso}>{dayMonth.format(date).replace(".", "")}</time>
      <span className={styles.stayWeekday}>{weekdayYear.format(date)}</span>
    </div>
  );
};

const ReservationConfirmationPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  // Recién creada: llega por state (sin pedirla). Si se recarga la página, se busca en el backend.
  const fromState = location.state?.reservation;
  const initial = fromState && String(fromState.resSec) === String(id) ? fromState : null;

  const [fetched, setFetched] = useState(null); // reserva traída del backend
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // "Reintentar" lo sube

  const reservation = initial ?? fetched;
  const loading = !reservation && !error;

  useEffect(() => {
    if (initial) return undefined;
    const controller = new AbortController();
    getReservationById(id, { signal: controller.signal })
      .then(setFetched)
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          ERROR_COPY[err.response?.status] ??
            (err.response
              ? err.response.data?.message ?? "No pudimos cargar la reserva."
              : "No pudimos conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.")
        );
      });
    return () => controller.abort();
  }, [id, initial, reloadKey]);

  const retry = () => {
    setError(null);
    setReloadKey((k) => k + 1);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <p className={styles.state} role="status">Cargando tu reserva…</p>
      </div>
    );
  }

  if (error || !reservation) {
    return (
      <div className={styles.page}>
        <div className={styles.state} role="alert">
          <p>{error ?? "No pudimos cargar la reserva."}</p>
          <div className={styles.actions}>
            <button type="button" className={styles.primaryBtn} onClick={retry}>Reintentar</button>
            <Link to="/dashboard/my-reservations" className={styles.secondaryBtn}>Ir a mis reservas</Link>
          </div>
        </div>
      </div>
    );
  }

  const r = reservation;
  const copy = STATUS_COPY[r.status] ?? STATUS_COPY.PENDING;
  const { Icon } = copy;
  const tone = r.status === "CONFIRMED" ? styles.toneOk : styles.tonePending;
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const arrival = formatTime(r.arrivalTime);
  const hasNotes = Boolean(arrival || r.comments);

  return (
    <div className={styles.page}>
      <div className={`${styles.wrap} ${tone}`}>
        <header className={styles.intro}>
          <Icon size={28} className={styles.introIcon} aria-hidden="true" />
          <div>
            <h1 className={styles.title}>{copy.title}</h1>
            <p className={styles.lead}>{copy.text}</p>
          </div>
        </header>

        {/* El pase de estadía: lo memorable de la página */}
        <section className={styles.pass} aria-label="Resumen de la estadía">
          <div className={styles.passMain}>
            <Link to={`/hoteles/${r.hotSec}`} className={styles.hotel}>{r.hotName}</Link>
            {r.unitName && r.unitName !== r.hotName && <p className={styles.unit}>{r.unitName}</p>}

            <div className={styles.stay}>
              <StayDate label="Llegada" iso={r.checkIn} />
              <span className={styles.nights}>
                <span className={styles.nightsText}>{r.nights} {r.nights === 1 ? "noche" : "noches"}</span>
              </span>
              <StayDate label="Salida" iso={r.checkOut} />
            </div>
          </div>

          <div className={styles.passStub}>
            <span className={styles.stubLabel}>Reserva</span>
            <span className={styles.stubNumber}>#{r.resSec}</span>
            <span className={styles.stamp}>{copy.stamp}</span>
          </div>
        </section>

        <div className={styles.details}>
          <section className={styles.block} aria-labelledby="detalle-title">
            <h2 id="detalle-title" className={styles.blockTitle}>Detalle y precio</h2>
            <dl className={styles.rows}>
              <div className={styles.row}>
                <dt>Huéspedes</dt>
                <dd>{r.guests}</dd>
              </div>
              <div className={styles.row}>
                <dt>{formatCOP(r.pricePerNight)} por noche, {r.nights} {r.nights === 1 ? "noche" : "noches"}</dt>
                <dd>{formatCOP(r.totalPrice)}</dd>
              </div>
              <div className={`${styles.row} ${styles.rowTotal}`}>
                <dt>Total</dt>
                <dd>{formatCOP(r.totalPrice)}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.block} aria-labelledby="huesped-title">
            <h2 id="huesped-title" className={styles.blockTitle}>Huésped</h2>
            <dl className={styles.rows}>
              {fullName && (
                <div className={styles.row}>
                  <dt>Nombre</dt>
                  <dd>{fullName}</dd>
                </div>
              )}
              <div className={styles.row}>
                <dt>Correo</dt>
                <dd>{r.userEmail ?? user?.email}</dd>
              </div>
            </dl>
            <p className={styles.emailNote}>
              Te enviamos un correo a <strong>{r.userEmail ?? user?.email}</strong> con los detalles de tu reserva
              y el contacto del alojamiento.
            </p>

            <h2 className={`${styles.blockTitle} ${styles.blockTitleSpaced}`}>Notas para el anfitrión</h2>
            {hasNotes ? (
              <dl className={styles.rows}>
                {arrival && (
                  <div className={styles.row}>
                    <dt>Hora estimada de llegada</dt>
                    <dd>{arrival}</dd>
                  </div>
                )}
                {r.comments && (
                  <div className={styles.rowStacked}>
                    <dt>Comentarios</dt>
                    <dd className={styles.comment}>{r.comments}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className={styles.empty}>No agregaste hora de llegada ni comentarios.</p>
            )}
          </section>
        </div>

        <div className={styles.actions}>
          <Link to="/dashboard/my-reservations" className={styles.primaryBtn}>Ver mis reservas</Link>
          <Link to="/hoteles" className={styles.secondaryBtn}>Seguir explorando</Link>
        </div>
      </div>
    </div>
  );
};

export default ReservationConfirmationPage;
