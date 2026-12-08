import { ChevronLeft, ChevronRight } from "lucide-react";
import { PickerDay } from "@mui/x-date-pickers/PickerDay";
import styles from "./BookingCard.module.css";

const ISO = "YYYY-MM-DD";

// Día del calendario doble de rango (slot `day` de DateCalendar).
// Marca las fechas ocupadas (tachado + rojo), los extremos elegidos y el rango intermedio (confirmado o en hover).
export const BookingDay = ({ blocked, checkIn, checkOut, hoverDate, onHoverDay, className, ...other }) => {
  const { day, outsideCurrentMonth } = other;
  const classes = [className];
  let booked = false;

  if (!outsideCurrentMonth) {
    booked = blocked?.has(day.format(ISO)) ?? false;
    const isStart = Boolean(checkIn?.isValid() && day.isSame(checkIn, "day"));
    const isEnd = Boolean(checkOut?.isValid() && day.isSame(checkOut, "day"));
    const hasRange = Boolean(checkIn?.isValid() && checkOut?.isValid() && checkOut.isAfter(checkIn, "day"));
    const previewEnd =
      !hasRange && checkIn?.isValid() && hoverDate?.isValid() && hoverDate.isAfter(checkIn, "day")
        ? hoverDate
        : null;
    const rangeEnd = hasRange ? checkOut : previewEnd;

    if (booked) classes.push(styles.dayBooked);
    if (isStart || isEnd) {
      classes.push(styles.dayEndpoint);
    } else if (rangeEnd && day.isAfter(checkIn, "day") && day.isBefore(rangeEnd, "day") && !booked) {
      classes.push(styles.dayInRange);
    }
  }

  return (
    <PickerDay
      {...other}
      onMouseEnter={(e) => {
        other.onMouseEnter?.(e);
        if (!outsideCurrentMonth && !other.disabled) onHoverDay?.(day);
      }}
      className={classes.filter(Boolean).join(" ")}
      title={booked ? "Ocupado" : undefined}
    />
  );
};

// Encabezado sincronizado para cada DateCalendar del selector doble (o único en mobile).
export const SyncedCalendarHeader = ({ currentMonth, position = "single", onPrev, onNext, disablePrev }) => {
  const showPrev = position === "left" || position === "single";
  const showNext = position === "right" || position === "single";

  return (
    <div className={styles.calHeader}>
      {showPrev ? (
        <button
          type="button"
          className={styles.calNavBtn}
          onClick={onPrev}
          disabled={disablePrev}
          aria-label="Mes anterior"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      ) : (
        <span className={styles.calNavSpacer} aria-hidden="true" />
      )}

      <span className={styles.calMonthLabel}>
        {currentMonth.locale("es").format("MMMM YYYY")}
      </span>

      {showNext ? (
        <button
          type="button"
          className={styles.calNavBtn}
          onClick={onNext}
          aria-label="Mes siguiente"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ) : (
        <span className={styles.calNavSpacer} aria-hidden="true" />
      )}
    </div>
  );
};

// Barra inferior del calendario de rango: leyenda de estados + acciones Limpiar / Listo.
export const CalendarLegend = ({ onClear, onClose, hasSelection }) => (
  <div className={styles.legendBar}>
    <div className={styles.legendItems}>
      <span className={styles.legendItem}>
        <span className={`${styles.legendSwatch} ${styles.legendBooked}`}>8</span>
        Ocupado
      </span>
      <span className={styles.legendItem}>
        <span className={`${styles.legendSwatch} ${styles.legendSelected}`}>8</span>
        Seleccionado
      </span>
    </div>
    <div className={styles.legendActions}>
      {hasSelection && (
        <button type="button" className={styles.legendClear} onClick={onClear}>
          Limpiar
        </button>
      )}
      <button type="button" className={styles.legendAccept} onClick={onClose}>
        Listo
      </button>
    </div>
  </div>
);
