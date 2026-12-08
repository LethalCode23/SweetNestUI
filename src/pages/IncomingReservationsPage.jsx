import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { getIncomingReservations, confirmReservation } from "../services/reservationServices/reservationService";
import { baseColumns, STATUS_OPTIONS } from "../components/Reservations/reservationFormat";
import { DataTable } from "../components/ui/DataTable/DataTable";
import { FilterSelect } from "../components/ui/FilterSelect/FilterSelect";
import { ConfirmDialog } from "../components/ui/ConfirmDialog/ConfirmDialog";
import { useConfirmDelete } from "../components/ui/ConfirmDialog/useConfirmDelete";
import { MODULES, ACTIONS } from "../constants/modules";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../Utils/apiError";
import ui from "../components/ui/catalog.module.css";

const GUEST_COLUMN = {
  key: "userEmail",
  header: "Huésped",
  sortable: true,
  render: (r) => <span className={ui.muted}>{r.userEmail}</span>,
};

/**
 * Sprint III · Fase 4: bandeja del anfitrión (GET /reservations/incoming).
 * Muestra las reservas de los alojamientos donde el usuario es anfitrión y permite
 * confirmar las pendientes (hoteles con "Requiere confirmación del anfitrión").
 */
export default function IncomingReservationsPage() {

  const { hasActionPermission } = useAuth();
  const canConfirm = hasActionPermission(MODULES.INCOMING_RESERVATIONS, ACTIONS.UPDATE);

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Arranca en "Pendientes": es lo que el anfitrión tiene que resolver.
  const [statusFilter, setStatusFilter] = useState("PENDING");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReservations(await getIncomingReservations());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const confirm = useConfirmDelete({
    onDelete: (r) => confirmReservation(r.resSec),
    onDone: load,
    conflictMessage: "Esta reserva ya no está pendiente: recarga la lista.",
  });

  const pendingCount = reservations.filter((r) => r.status === "PENDING").length;
  const rows = reservations.filter((r) => !statusFilter || r.status === statusFilter);
  const [first, ...rest] = baseColumns(ui);

  return (
    <div className={ui.page}>
      <p className={ui.intro}>
        Reservas de los alojamientos donde eres anfitrión.
        {pendingCount > 0
          ? ` Tienes ${pendingCount} ${pendingCount === 1 ? "reserva pendiente" : "reservas pendientes"} de confirmar.`
          : " No tienes reservas pendientes."}
      </p>

      <DataTable
        ariaLabel="Reservas recibidas"
        columns={[first, GUEST_COLUMN, ...rest]}
        rows={rows}
        rowKey={(r) => r.resSec}
        loading={loading}
        error={error}
        onRetry={load}
        search={{ placeholder: "Buscar por alojamiento o huésped", keys: ["hotName", "unitName", "userEmail"] }}
        filters={
          <FilterSelect label="Filtrar por estado" allLabel="Todos los estados"
            value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />
        }
        filtersActive={Boolean(statusFilter)}
        onClearFilters={() => setStatusFilter("")}
        rowActions={canConfirm ? (r) => [
          { label: "Confirmar reserva", icon: CheckCircle2, onClick: confirm.request, hidden: r.status !== "PENDING" },
        ] : undefined}
        defaultSort={{ key: "checkIn", dir: "asc" }}
        emptyState={{
          title: "No hay reservas recibidas",
          description: "Cuando un huésped reserve uno de los alojamientos donde eres anfitrión, aparecerá acá.",
        }}
      />

      <ConfirmDialog
        {...confirm.dialogProps}
        tone="primary"
        title={`¿Confirmar la reserva de ${confirm.target?.userEmail ?? ""}?`}
        description={confirm.target
          ? `${confirm.target.hotName} · ${confirm.target.checkIn} → ${confirm.target.checkOut}. El huésped verá su reserva como confirmada.`
          : ""}
        confirmLabel="Confirmar reserva"
        loadingLabel="Confirmando…"
        cancelLabel="Volver"
      />
    </div>
  );
}
