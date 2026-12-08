import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Star, Minus, Plus, CheckCircle2, Clock, Calendar as CalendarIcon } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/es";
import Alert from "@mui/material/Alert";
import Popover from "@mui/material/Popover";
import useMediaQuery from "@mui/material/useMediaQuery";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { esES } from "@mui/x-date-pickers/locales";
import { formatCOP } from "../../constants/listingData";
import { getUnavailableDates, getUnits, getAvailableUnits } from "../../services/hotelServices/hotelService";
import { createReservation } from "../../services/reservationServices/reservationService";
import { useAuth } from "../../context/AuthContext";
import { formatRating, ratingCountLabel } from "../../Utils/rating";
import { BookingDay, CalendarLegend, SyncedCalendarHeader } from "./BookingDay";
import styles from "./BookingCard.module.css";

const ISO = "YYYY-MM-DD";
const pickerLocaleText = esES.components.MuiLocalizationProvider.defaultProps.localeText;
const draftKey = (hotSec) => `sn.pendingBooking.${hotSec}`;
const calendarSlots = { day: BookingDay, calendarHeader: SyncedCalendarHeader };

// Mensajes propios para los códigos de negocio del backend (si no, se usa el message que manda)
const ERROR_BY_CODE = {
  1011: "Esa unidad ya está reservada en esas fechas. Actualizamos la disponibilidad: elige otras fechas u otra unidad.",
  1013: "Son más huéspedes de los que admite la unidad.",
  1014: "La fecha de salida debe ser posterior a la de llegada.",
  1015: "La fecha de llegada no puede estar en el pasado.",
};

// Un rango es válido si ninguna noche (checkIn … día anterior a checkOut) está bloqueada.
// El checkOut sí puede ser un día bloqueado: ese día entra otro huésped. Ver docs/calendario-fechas-ocupadas.md.
const isRangeFree = (checkIn, checkOut, blocked) => {
  for (let d = checkIn; d.isBefore(checkOut, "day"); d = d.add(1, "day")) {
    if (blocked.has(d.format(ISO))) return false;
  }
  return true;
};

// Borrador guardado antes de mandar al login (vuelve con las fechas, la unidad y los huéspedes)
const readDraft = (hotSec) => {
  try {
    const raw = sessionStorage.getItem(draftKey(hotSec));
    if (!raw) return null;
    sessionStorage.removeItem(draftKey(hotSec));
    const d = JSON.parse(raw);
    const checkIn = d.checkIn ? dayjs(d.checkIn) : null;
    // Si la llegada ya pasó, el borrador no sirve
    if (!checkIn?.isValid() || checkIn.isBefore(dayjs(), "day")) return null;
    return { ...d, checkIn, checkOut: d.checkOut ? dayjs(d.checkOut) : null };
  } catch {
    return null;
  }
};

const longDate = (iso) => dayjs(iso).locale("es").format("D [de] MMMM YYYY");
const shortDate = (d) => (d?.isValid() ? d.locale("es").format("D MMM YYYY") : "Agregar fecha");

export const BookingCard = ({ hotSec, rating }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useMediaQuery("(max-width: 720px)");
  const dateRowRef = useRef(null);

  // El borrador se lee una sola vez al montar
  const [draft] = useState(() => readDraft(hotSec));

  const [checkIn, setCheckIn] = useState(draft?.checkIn ?? null);
  const [checkOut, setCheckOut] = useState(draft?.checkOut ?? null);
  const [guests, setGuests] = useState(draft?.guests ?? 1);
  const [selectedUnitId, setSelectedUnitId] = useState(draft?.unitId ?? null);

  // Estado del calendario doble sincronizado (HU #23)
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selecting, setSelecting] = useState("checkIn"); // "checkIn" | "checkOut"
  const [baseMonth, setBaseMonth] = useState(() => (draft?.checkIn ?? dayjs()).startOf("month"));
  const [hoverDate, setHoverDate] = useState(null);

  const [unavailable, setUnavailable] = useState([]); // ISO ordenado, como lo manda el backend
  const [totalUnits, setTotalUnits] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [units, setUnits] = useState([]); // todas las activas (para "desde $X" y capacidad)
  const [available, setAvailable] = useState(null); // libres en el rango elegido (null = sin rango)
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableError, setAvailableError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0); // sube tras un 409, "Reintentar" o "Hacer otra reserva"

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [result, setResult] = useState(null);

  // Fechas ocupadas + unidades del hotel (HU #23: avisa si falla cualquiera de las dos y permite Reintentar)
  useEffect(() => {
    if (!hotSec) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    const from = dayjs().format(ISO);
    const to = dayjs().add(360, "day").format(ISO);

    Promise.allSettled([
      getUnavailableDates(hotSec, { from, to, signal }),
      getUnits(hotSec, { signal }),
    ]).then(([datesRes, unitsRes]) => {
      if (signal.aborted) return;

      const errors = [];

      if (datesRes.status === "fulfilled") {
        setUnavailable(datesRes.value?.unavailableDates ?? []);
        setTotalUnits(datesRes.value?.totalUnits ?? null);
      } else {
        setUnavailable([]);
        errors.push(
          datesRes.reason?.response?.data?.message ?? "No pudimos cargar las fechas ocupadas."
        );
      }

      if (unitsRes.status === "fulfilled") {
        setUnits(unitsRes.value ?? []);
      } else {
        setUnits([]);
        errors.push(
          unitsRes.reason?.response?.data?.message ?? "No pudimos cargar las unidades del alojamiento."
        );
      }

      setLoadError(errors.length ? errors.join(" ") : null);
    });

    return () => controller.abort();
  }, [hotSec, refreshKey]);

  const blocked = useMemo(() => new Set(unavailable), [unavailable]);

  const hasRange = Boolean(checkIn?.isValid() && checkOut?.isValid() && checkOut.isAfter(checkIn, "day"));
  const rangeFree = hasRange && isRangeFree(checkIn, checkOut, blocked);
  const noUnits = totalUnits === 0;
  const checkInIso = hasRange ? checkIn.format(ISO) : null;
  const checkOutIso = hasRange ? checkOut.format(ISO) : null;

  // Unidades libres del rango elegido
  useEffect(() => {
    if (!hotSec || !rangeFree) {
      setAvailable(null);
      setAvailableError(null);
      return undefined;
    }
    const controller = new AbortController();
    setAvailableLoading(true);
    setAvailableError(null);
    getAvailableUnits(hotSec, checkInIso, checkOutIso, { signal: controller.signal })
      .then((list) => {
        setAvailable(list);
        // Si la unidad elegida ya no está libre (o hay una sola), se ajusta la selección
        setSelectedUnitId((current) => {
          if (list.some((u) => u.uniSec === current)) return current;
          return list.length === 1 ? list[0].uniSec : null;
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setAvailable([]);
        setAvailableError(err.response?.data?.message ?? "No se pudo consultar la disponibilidad para esas fechas.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setAvailableLoading(false);
      });
    return () => controller.abort();
  }, [hotSec, rangeFree, checkInIso, checkOutIso, refreshKey]);

  // Primer día bloqueado después de la llegada: no se permite cruzar fechas ocupadas.
  const lastCheckOut = useMemo(() => {
    if (!checkIn?.isValid()) return null;
    const from = checkIn.format(ISO);
    const next = unavailable.find((iso) => iso > from);
    return next ? dayjs(next) : null;
  }, [checkIn, unavailable]);

  const today = useMemo(() => dayjs().startOf("day"), []);
  const currentStartMonth = today.startOf("month");
  const leftMonth = baseMonth;
  const rightMonth = useMemo(() => baseMonth.add(1, "month"), [baseMonth]);
  const disablePrevMonth = !leftMonth.isAfter(currentStartMonth, "month");

  const shouldDisableCalendarDay = (day) => {
    if (day.isBefore(today, "day")) return true;
    const iso = day.format(ISO);
    // Fechas ocupadas siempre en rojo y deshabilitadas
    if (blocked.has(iso)) return true;
    // Al elegir la salida, bloquear cualquier fecha que cruce un tramo ocupado
    if (selecting === "checkOut" && checkIn?.isValid() && !checkOut && lastCheckOut) {
      if (day.isAfter(lastCheckOut, "day")) return true;
    }
    return false;
  };

  const openCalendar = (step) => {
    if (noUnits) return;
    const nextStep = step === "checkOut" && checkIn?.isValid() ? "checkOut" : "checkIn";
    setSelecting(nextStep);
    const focusDate = nextStep === "checkOut" && checkOut?.isValid() ? checkOut : checkIn;
    if (focusDate?.isValid()) {
      setBaseMonth(focusDate.startOf("month"));
    }
    setCalendarOpen(true);
  };

  const handleDaySelect = (value) => {
    if (!value?.isValid()) return;
    setSubmitError(null);
    setHoverDate(null);

    // Iniciar o reiniciar la llegada
    if (
      selecting === "checkIn" ||
      !checkIn?.isValid() ||
      (checkIn?.isValid() && checkOut?.isValid()) ||
      !value.isAfter(checkIn, "day")
    ) {
      setCheckIn(value);
      setCheckOut(null);
      setSelecting("checkOut");
      return;
    }

    // Elegir salida: nunca permitir que el rango cruce noches ocupadas
    if (!isRangeFree(checkIn, value, blocked)) {
      setCheckIn(value);
      setCheckOut(null);
      setSelecting("checkOut");
      return;
    }

    setCheckOut(value);
    setSelecting("checkIn");
  };

  const handleHoverDay = (day) => {
    if (selecting === "checkOut" && checkIn?.isValid() && !checkOut) {
      if (day.isAfter(checkIn, "day") && isRangeFree(checkIn, day, blocked)) {
        setHoverDate(day);
      } else {
        setHoverDate(null);
      }
    }
  };

  const clearDates = () => {
    setCheckIn(null);
    setCheckOut(null);
    setHoverDate(null);
    setSelecting("checkIn");
    setSubmitError(null);
  };

  const retryAvailability = () => {
    setLoadError(null);
    setAvailableError(null);
    setRefreshKey((k) => k + 1);
  };

  // Unidad elegida (solo entre las libres del rango) y precios reales
  const selectedUnit = available?.find((u) => u.uniSec === selectedUnitId) ?? null;
  const minPrice = units.length ? Math.min(...units.map((u) => u.uniPrice)) : null;
  const maxGuests = selectedUnit?.uniCapacity ?? (units.length ? Math.max(...units.map((u) => u.uniCapacity)) : 1);
  const safeGuests = Math.min(Math.max(guests, 1), maxGuests);
  const nights = hasRange ? checkOut.diff(checkIn, "day") : 0;
  const total = selectedUnit && nights ? selectedUnit.uniPrice * nights : null;

  const noneFree = rangeFree && !availableLoading && available?.length === 0;
  const needsUnitChoice = rangeFree && (available?.length ?? 0) > 1;
  const canReserve = rangeFree && Boolean(selectedUnit) && !availableLoading && !submitting && !noUnits;

  const handleReserve = async () => {
    if (!canReserve) return;
    const payload = { unitId: selectedUnit.uniSec, checkIn: checkInIso, checkOut: checkOutIso, guests: safeGuests };

    // Sin sesión: guardar el borrador, ir al login y volver acá con todo elegido
    if (!user) {
      try {
        sessionStorage.setItem(draftKey(hotSec), JSON.stringify(payload));
      } catch {
        /* sin storage: el usuario vuelve y elige de nuevo */
      }
      navigate("/login", { state: { from: location } });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      setResult(await createReservation(payload));
    } catch (err) {
      const code = err.response?.data?.code;
      setSubmitError(ERROR_BY_CODE[code] ?? err.response?.data?.message ?? "No se pudo completar la reserva.");
      if (code === 1011) setRefreshKey((k) => k + 1); // alguien reservó antes: recargar disponibilidad
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setResult(null);
    setCheckIn(null);
    setCheckOut(null);
    setSelectedUnitId(null);
    setGuests(1);
    setSubmitError(null);
    setRefreshKey((k) => k + 1);
  };

  const ratingMini = (
    <div className={styles.ratingMini}>
      <Star size={14} className={styles.starFilled} />
      {rating?.ratingCount > 0 ? (
        <>
          <span className={styles.ratingValue}>{formatRating(rating.ratingAvg)}</span>
          <span className={styles.ratingCount}>· {ratingCountLabel(rating.ratingCount)}</span>
        </>
      ) : (
        <span className={styles.ratingCount}>Sin valoraciones</span>
      )}
    </div>
  );

  // ── Reserva hecha ─────────────────────────────────────────────────────
  if (result) {
    const confirmed = result.status === "CONFIRMED";
    const Icon = confirmed ? CheckCircle2 : Clock;
    return (
      <div className={styles.card}>
        <div className={styles.result} role="status" aria-live="polite">
          <Icon size={36} className={confirmed ? styles.resultIconOk : styles.resultIconPending} aria-hidden="true" />
          <h3 className={styles.resultTitle}>{confirmed ? "¡Reserva confirmada!" : "Reserva enviada"}</h3>
          <p className={styles.resultText}>
            {confirmed
              ? "Tu estadía quedó reservada."
              : "El anfitrión debe confirmarla. Puedes seguir su estado en «Mis reservas»."}
          </p>
        </div>

        <dl className={styles.breakdown}>
          <div className={styles.breakdownRow}>
            <dt className={styles.resultLabel}>Unidad</dt>
            <dd className={styles.breakdownValue}>{result.unitName}</dd>
          </div>
          <div className={styles.breakdownRow}>
            <dt className={styles.resultLabel}>Llegada</dt>
            <dd className={styles.breakdownValue}>{longDate(result.checkIn)}</dd>
          </div>
          <div className={styles.breakdownRow}>
            <dt className={styles.resultLabel}>Salida</dt>
            <dd className={styles.breakdownValue}>{longDate(result.checkOut)}</dd>
          </div>
          <div className={styles.breakdownRow}>
            <dt className={styles.resultLabel}>Huéspedes</dt>
            <dd className={styles.breakdownValue}>{result.guests}</dd>
          </div>
          <div className={styles.breakdownRow}>
            <dt className={styles.resultLabel}>
              {formatCOP(result.pricePerNight)} x {result.nights} {result.nights === 1 ? "noche" : "noches"}
            </dt>
            <dd className={styles.breakdownValue}>{formatCOP(result.totalPrice)}</dd>
          </div>
        </dl>

        <div className={styles.totalRow}>
          <span className={styles.totalLabel}>Total</span>
          <span className={styles.totalValue}>{formatCOP(result.totalPrice)}</span>
        </div>
        <p className={styles.taxNote}>Reserva #{result.resSec}</p>

        <button type="button" className={styles.secondaryBtn} onClick={() => navigate("/dashboard/my-reservations")}>
          Ver mis reservas
        </button>
        <button type="button" className={styles.secondaryBtn} onClick={startOver}>
          Hacer otra reserva
        </button>
      </div>
    );
  }

  // ── Formulario ────────────────────────────────────────────────────────
  const availabilityAlert = loadError || availableError;
  let notice = submitError;
  if (!notice) {
    if (noUnits) notice = "Este alojamiento no tiene unidades disponibles.";
    else if (hasRange && !rangeFree) notice = "El rango elegido incluye noches ocupadas.";
    else if (noneFree) notice = "No quedan unidades libres en esas fechas. Prueba con otras.";
  }

  const daySlotProps = {
    blocked,
    checkIn,
    checkOut,
    hoverDate,
    onHoverDay: handleHoverDay,
  };

  return (
    <div className={styles.card}>
      {/* Precio */}
      <div className={styles.priceHeader}>
        <p className={styles.currentPrice}>
          {selectedUnit ? (
            <>
              <span className={styles.priceValue}>{formatCOP(selectedUnit.uniPrice)}</span>
              <span className={styles.priceUnit}> / noche</span>
            </>
          ) : minPrice != null ? (
            <>
              <span className={styles.priceUnit}>Desde </span>
              <span className={styles.priceValue}>{formatCOP(minPrice)}</span>
              <span className={styles.priceUnit}> / noche</span>
            </>
          ) : (
            <span className={styles.priceUnit}>Elige las fechas para ver el precio</span>
          )}
        </p>
        {ratingMini}
      </div>

      {/* HU #23 (5.5 / 5.6): error al cargar disponibilidad o unidades con botón Reintentar */}
      {availabilityAlert && (
        <Alert
          severity="error"
          className={styles.loadAlert}
          action={
            <button type="button" className={styles.retryBtn} onClick={retryAvailability}>
              Reintentar
            </button>
          }
        >
          {availabilityAlert}
        </Alert>
      )}

      {/* Fechas y huéspedes */}
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={pickerLocaleText}>
        <div className={styles.selectors}>
          <div className={styles.dateRow} ref={dateRowRef}>
            <button
              type="button"
              className={`${styles.dateTrigger} ${calendarOpen && selecting === "checkIn" ? styles.dateTriggerActive : ""}`}
              disabled={noUnits}
              onClick={() => openCalendar("checkIn")}
              aria-haspopup="dialog"
              aria-expanded={calendarOpen}
            >
              <span className={styles.fieldLabel}>Llegada</span>
              <span className={`${styles.dateValue} ${!checkIn ? styles.datePlaceholder : ""}`}>
                <CalendarIcon size={14} className={styles.dateIcon} aria-hidden="true" />
                {shortDate(checkIn)}
              </span>
            </button>
            <button
              type="button"
              className={`${styles.dateTrigger} ${calendarOpen && selecting === "checkOut" ? styles.dateTriggerActive : ""}`}
              disabled={noUnits}
              onClick={() => openCalendar("checkOut")}
              aria-haspopup="dialog"
              aria-expanded={calendarOpen}
            >
              <span className={styles.fieldLabel}>Salida</span>
              <span className={`${styles.dateValue} ${!checkOut ? styles.datePlaceholder : ""}`}>
                <CalendarIcon size={14} className={styles.dateIcon} aria-hidden="true" />
                {shortDate(checkOut)}
              </span>
            </button>
          </div>

          <Popover
            open={calendarOpen}
            anchorEl={dateRowRef.current}
            onClose={() => {
              setCalendarOpen(false);
              setHoverDate(null);
            }}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{
              paper: { className: styles.pickerPaper },
            }}
          >
            <div
              className={styles.rangeDialog}
              onMouseLeave={() => setHoverDate(null)}
            >
              <div className={styles.rangeDialogTop}>
                <span className={styles.rangeStepHint}>
                  {selecting === "checkOut" && checkIn?.isValid() && !checkOut
                    ? "Selecciona tu fecha de salida"
                    : "Selecciona tu fecha de llegada"}
                </span>
                {nights > 0 && (
                  <span className={styles.rangeNightsBadge}>
                    {nights} {nights === 1 ? "noche" : "noches"}
                  </span>
                )}
              </div>

              <div className={isMobile ? styles.calendarsSingle : styles.calendarsDual}>
                <DateCalendar
                  key={leftMonth.format("YYYY-MM")}
                  value={null}
                  referenceDate={leftMonth}
                  onChange={handleDaySelect}
                  views={["day"]}
                  reduceAnimations
                  disableHighlightToday={false}
                  shouldDisableDate={shouldDisableCalendarDay}
                  slots={calendarSlots}
                  slotProps={{
                    day: daySlotProps,
                    calendarHeader: {
                      position: isMobile ? "single" : "left",
                      disablePrev: disablePrevMonth,
                      onPrev: () => setBaseMonth((m) => m.subtract(1, "month")),
                      onNext: () => setBaseMonth((m) => m.add(1, "month")),
                    },
                  }}
                />
                {!isMobile && (
                  <DateCalendar
                    key={rightMonth.format("YYYY-MM")}
                    value={null}
                    referenceDate={rightMonth}
                    onChange={handleDaySelect}
                    views={["day"]}
                    reduceAnimations
                    disableHighlightToday={false}
                    shouldDisableDate={shouldDisableCalendarDay}
                    slots={calendarSlots}
                    slotProps={{
                      day: daySlotProps,
                      calendarHeader: {
                        position: "right",
                        disablePrev: false,
                        onPrev: () => setBaseMonth((m) => m.subtract(1, "month")),
                        onNext: () => setBaseMonth((m) => m.add(1, "month")),
                      },
                    }}
                  />
                )}
              </div>

              <CalendarLegend
                hasSelection={Boolean(checkIn || checkOut)}
                onClear={clearDates}
                onClose={() => {
                  setCalendarOpen(false);
                  setHoverDate(null);
                }}
              />
            </div>
          </Popover>

          <div className={styles.guestRow}>
            <div className={styles.guestInfo}>
              <span className={styles.fieldLabel} id="guests-label">Huéspedes</span>
              <span className={styles.guestValue} aria-live="polite">
                {safeGuests} {safeGuests === 1 ? "huésped" : "huéspedes"}
                <span className={styles.guestMax}> · máx. {maxGuests}</span>
              </span>
            </div>
            <div className={styles.stepper} role="group" aria-labelledby="guests-label">
              <button
                type="button"
                className={styles.stepBtn}
                aria-label="Quitar un huésped"
                disabled={safeGuests <= 1}
                onClick={() => setGuests(safeGuests - 1)}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.stepBtn}
                aria-label="Agregar un huésped"
                disabled={safeGuests >= maxGuests}
                onClick={() => setGuests(safeGuests + 1)}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        {unavailable.length > 0 && (
          <p className={styles.bookedHint}>
            <span className={styles.bookedHintSwatch} aria-hidden="true" />
            Los días tachados en rojo ya están reservados.
          </p>
        )}
      </LocalizationProvider>

      {/* Unidad: se elige solo si hay más de una libre en el rango */}
      {needsUnitChoice && (
        <fieldset className={styles.units}>
          <legend className={styles.unitsLegend}>Elige la unidad</legend>
          <div className={styles.unitList} role="radiogroup">
            {available.map((u) => {
              const on = u.uniSec === selectedUnitId;
              return (
                <label key={u.uniSec} className={`${styles.unitOption} ${on ? styles.unitOptionOn : ""}`}>
                  <input
                    type="radio"
                    name={`unit-${hotSec}`}
                    className={styles.unitRadio}
                    checked={on}
                    onChange={() => { setSelectedUnitId(u.uniSec); setSubmitError(null); }}
                  />
                  <span className={styles.unitText}>
                    <span className={styles.unitName}>{u.uniName}</span>
                    <span className={styles.unitMeta}>Hasta {u.uniCapacity} {u.uniCapacity === 1 ? "huésped" : "huéspedes"}</span>
                  </span>
                  <span className={styles.unitPrice}>{formatCOP(u.uniPrice)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {rangeFree && available?.length === 1 && selectedUnit && (
        <p className={styles.unitSingle}>Unidad: <strong>{selectedUnit.uniName}</strong></p>
      )}

      {notice && <p className={styles.notice} role="alert">{notice}</p>}

      <button type="button" className={styles.reserveBtn} disabled={!canReserve} onClick={handleReserve}>
        {submitting
          ? "Reservando…"
          : availableLoading
            ? "Consultando disponibilidad…"
            : needsUnitChoice && !selectedUnit
              ? "Elige una unidad"
              : "Reservar ahora"}
      </button>
      <p className={styles.noCharge}>
        {user
          ? "No se realizará ningún cargo en este momento."
          : "Te pediremos iniciar sesión y volverás aquí con tu selección."}
      </p>

      {/* Total real: noches × precio de la unidad (lo mismo que calcula el backend) */}
      {total != null && (
        <>
          <dl className={styles.breakdown}>
            <div className={styles.breakdownRow}>
              <dt className={styles.breakdownLabel}>
                {formatCOP(selectedUnit.uniPrice)} x {nights} {nights === 1 ? "noche" : "noches"}
              </dt>
              <dd className={styles.breakdownValue}>{formatCOP(total)}</dd>
            </div>
          </dl>
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>Total (COP)</span>
            <span className={styles.totalValue}>{formatCOP(total)}</span>
          </div>
        </>
      )}
    </div>
  );
};
