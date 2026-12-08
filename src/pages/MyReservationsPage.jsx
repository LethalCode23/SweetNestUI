import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { XCircle } from "lucide-react";
import { getMyReservations, cancelReservation } from "../services/reservationServices/reservationService";
import { baseColumns, STATUS_OPTIONS } from "../components/Reservations/reservationFormat";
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

  const rows = reservations.filter((r) => !statusFilter || r.status === statusFilter);

  return (
    <div className={ui.page}>
      <p className={ui.intro}>
        Tus reservas en SweetNest. Las pendientes esperan la confirmación del anfitrión.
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
          <FilterSelect label="Filtrar por estado" allLabel="Todos los estados"
            value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />
        }
        filtersActive={Boolean(statusFilter)}
        onClearFilters={() => setStatusFilter("")}
        rowActions={canCancel ? (r) => [
          {
            label: "Cancelar reserva",
            icon: XCircle,
            tone: "danger",
            onClick: cancel.request,
            hidden: !CANCELLABLE.includes(r.status),
          },
        ] : undefined}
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
    </div>
  );
}
