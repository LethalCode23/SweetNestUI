import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History, XCircle } from "lucide-react";
import { getMyReservations, cancelReservation } from "../services/reservationServices/reservationService";
import { baseColumns, STATUS_OPTIONS, MOMENT_OPTIONS, stayMoment } from "../components/Reservations/reservationFormat";
import ReservationHistoryDrawer from "../components/Reservations/ReservationHistoryDrawer";
import { DataTable } from "../components/ui/DataTable/DataTable";
import { FilterSelect } from "../components/ui/FilterSelect/FilterSelect";
import { ConfirmDialog } from "../components/ui/ConfirmDialog/ConfirmDialog";
import { useConfirmDelete } from "../components/ui/ConfirmDialog/useConfirmDelete";
import { MODULES, ACTIONS } from "../constants/modules";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../Utils/apiError";
import ui from "../components/ui/catalog.module.css";

const CANCELLABLE = ["PENDING", "CONFIRMED"];

/** Sprint III · Fase 4: reservas del usuario logueado (GET /reservations/me), con opción de cancelar. */
export default function MyReservationsPage() {

  const { hasActionPermission } = useAuth();
  const canCancel = hasActionPermission(MODULES.MY_RESERVATIONS, ACTIONS.DELETE);

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [momentFilter, setMomentFilter] = useState(""); // "" | upcoming | current | past
  const [historyOf, setHistoryOf] = useState(null); // reserva cuyo historial está abierto

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReservations(await getMyReservations());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancel = useConfirmDelete({
    onDelete: (r) => cancelReservation(r.resSec),
    onDone: load,
    conflictMessage: "Esta reserva ya no se puede cancelar.",
  });

  const rows = reservations.filter((r) =>
    (!statusFilter || r.status === statusFilter) &&
    (!momentFilter || stayMoment(r) === momentFilter));

  return (
    <div className={ui.page}>
      <p className={ui.intro}>
        Tu historial de reservas en SweetNest, también las canceladas y las que ya terminaron.
        Las pendientes esperan la confirmación del anfitrión.
      </p>

      <DataTable
        ariaLabel="Mis reservas"
        columns={baseColumns(ui)}
        rows={rows}
        rowKey={(r) => r.resSec}
        loading={loading}
        error={error}
        onRetry={load}
        search={{ placeholder: "Buscar por alojamiento", keys: ["hotName", "unitName"] }}
        filters={
          <>
            <FilterSelect label="Filtrar por fecha" allLabel="Todas las fechas"
              value={momentFilter} onChange={setMomentFilter} options={MOMENT_OPTIONS} />
            <FilterSelect label="Filtrar por estado" allLabel="Todos los estados"
              value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />
          </>
        }
        filtersActive={Boolean(statusFilter || momentFilter)}
        onClearFilters={() => { setStatusFilter(""); setMomentFilter(""); }}
        rowActions={(r) => [
          { label: "Ver historial", icon: History, onClick: setHistoryOf },
          {
            label: "Cancelar reserva",
            icon: XCircle,
            tone: "danger",
            onClick: cancel.request,
            hidden: !canCancel || !CANCELLABLE.includes(r.status),
          },
        ]}
        defaultSort={{ key: "checkIn", dir: "desc" }}
        emptyState={{
          title: "Todavía no tienes reservas",
          description: <>Busca un alojamiento y reserva tus fechas. <Link to="/hoteles">Ver alojamientos</Link></>,
        }}
      />

      <ConfirmDialog
        {...cancel.dialogProps}
        title={`¿Cancelar tu reserva en «${cancel.target?.hotName ?? ""}»?`}
        description="Las fechas quedan libres para otros huéspedes. Esta acción no se puede deshacer."
        confirmLabel="Cancelar reserva"
        loadingLabel="Cancelando…"
        cancelLabel="Volver"
      />

      {historyOf && (
        <ReservationHistoryDrawer reservation={historyOf} viewer="guest" onClose={() => setHistoryOf(null)} />
      )}
    </div>
  );
}
