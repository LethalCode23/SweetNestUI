import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getUnits, createUnit, updateUnit, deleteUnit } from "../../services/hotelServices/hotelService";
import { getAll as getHotelTypes } from "../../services/hotelServices/typeHotelService";
import { unwrapList, apiErrorMessage } from "../../Utils/apiError";
import { FormDrawer } from "../ui/FormDrawer/FormDrawer";
import { FormSection } from "../ui/Form/Form";
import styles from "./HotelUnitsDrawer.module.css";

let tempId = 0;
const toItem = (u) => ({
  key: `u-${u.uniSec}`,
  uniSec: u.uniSec,
  uniName: u.uniName ?? "",
  uniCapacity: u.uniCapacity ?? 1,
  uniPrice: u.uniPrice ?? 0,
  original: u,
});

const changed = (it) =>
  it.uniName.trim() !== it.original.uniName ||
  Number(it.uniCapacity) !== it.original.uniCapacity ||
  Number(it.uniPrice) !== it.original.uniPrice;

/**
 * Unidades reservables de un alojamiento (Sprint III · Fase 4). Se editan en el drawer
 * y se guardan juntas: PUT las modificadas, POST las nuevas, DELETE las quitadas.
 * Los tipos de una sola unidad solo permiten editar la suya (el backend rechaza crear más).
 */
export default function HotelUnitsDrawer({ hotel, onSuccess, onClose }) {

  const [items, setItems] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [multiUnit, setMultiUnit] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let alive = true;
    Promise.all([getUnits(hotel.hotSec), getHotelTypes().catch(() => [])])
      .then(([units, types]) => {
        if (!alive) return;
        setItems(units.map(toItem));
        const type = unwrapList(types).find((t) => t.typSec === hotel.typeId);
        setMultiUnit(type ? type.typMultiUnit !== "N" : true);
      })
      .catch((err) => alive && setLoadError(apiErrorMessage(err)))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [hotel.hotSec, hotel.typeId]);

  const setField = (key, field, value) => {
    setItems((list) => list.map((it) => (it.key === key ? { ...it, [field]: value } : it)));
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const add = () => {
    tempId += 1;
    setItems((list) => [...list, {
      key: `new-${tempId}`, uniSec: null, uniName: "", uniCapacity: 2, uniPrice: hotel.hotCost ?? 0, original: null,
    }]);
  };

  const remove = (it) => {
    setItems((list) => list.filter((x) => x.key !== it.key));
    if (it.uniSec) setRemoved((r) => [...r, it]);
  };

  const validate = () => {
    const next = {};
    items.forEach((it) => {
      const e = {};
      if (!it.uniName.trim()) e.uniName = "Escribe un nombre.";
      if (!Number.isInteger(Number(it.uniCapacity)) || Number(it.uniCapacity) < 1) e.uniCapacity = "Mínimo 1.";
      if (it.uniPrice === "" || Number(it.uniPrice) < 0) e.uniPrice = "Precio inválido.";
      if (Object.keys(e).length) next[it.key] = e;
    });
    if (items.length === 0) next.list = "El alojamiento necesita al menos una unidad para poder reservarse.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return false;

    const payloadOf = (it) => ({
      hotSec: hotel.hotSec,
      uniName: it.uniName.trim(),
      uniCapacity: Number(it.uniCapacity),
      uniPrice: Number(it.uniPrice),
      uniState: "A",
    });

    // Primero altas y cambios, después bajas: así nunca se intenta borrar la última unidad.
    for (const it of items) {
      if (!it.uniSec) await createUnit(payloadOf(it));
      else if (changed(it)) await updateUnit(it.uniSec, payloadOf(it));
    }
    for (const it of removed) {
      await deleteUnit(it.uniSec);
    }
    await onSuccess?.();
  };

  return (
    <FormDrawer
      size="md"
      title={`Unidades de «${hotel.hotName}»`}
      description="Lo que se reserva es la unidad: cada una tiene su capacidad y su precio por noche."
      submitLabel="Guardar unidades"
      canSubmit={!loading && !loadError}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormSection
        title={multiUnit ? "Unidades reservables" : "Unidad del alojamiento"}
        description={multiUnit
          ? "Habitaciones, suites o apartamentos que se reservan por separado."
          : "Este tipo de alojamiento se reserva completo: tiene una sola unidad. Su precio sigue al costo por noche del hotel."}
      >
        {loading && <p className={styles.note}>Cargando unidades…</p>}
        {loadError && <p className={styles.error} role="alert">{loadError}</p>}

        {!loading && !loadError && (
          <>
            <ul className={styles.list}>
              {items.map((it, i) => {
                const e = errors[it.key] ?? {};
                return (
                  <li key={it.key} className={styles.unit}>
                    <label className={styles.field}>
                      <span className={styles.label}>Nombre</span>
                      <input className="sn-input" value={it.uniName} aria-invalid={Boolean(e.uniName)}
                        placeholder={`Habitación ${101 + i}`}
                        onChange={(ev) => setField(it.key, "uniName", ev.target.value)} />
                      {e.uniName && <span className={styles.fieldError}>{e.uniName}</span>}
                    </label>
                    <label className={styles.field}>
                      <span className={styles.label}>Huéspedes</span>
                      <input className="sn-input" type="number" min={1} step={1} inputMode="numeric"
                        value={it.uniCapacity} aria-invalid={Boolean(e.uniCapacity)}
                        onChange={(ev) => setField(it.key, "uniCapacity", ev.target.value)} />
                      {e.uniCapacity && <span className={styles.fieldError}>{e.uniCapacity}</span>}
                    </label>
                    <label className={styles.field}>
                      <span className={styles.label}>Precio / noche (COP)</span>
                      <input className="sn-input" type="number" min={0} step={1000} inputMode="numeric"
                        value={it.uniPrice} aria-invalid={Boolean(e.uniPrice)}
                        disabled={!multiUnit}
                        title={multiUnit ? undefined : "Se edita con el costo por noche del hotel"}
                        onChange={(ev) => setField(it.key, "uniPrice", ev.target.value)} />
                      {e.uniPrice && <span className={styles.fieldError}>{e.uniPrice}</span>}
                    </label>
                    {multiUnit && (
                      <button type="button" className="sn-btn sn-btn--ghost sn-btn--icon" onClick={() => remove(it)}
                        aria-label={`Quitar ${it.uniName || "unidad"}`} title="Quitar unidad">
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            {errors.list && <p className={styles.error} role="alert">{errors.list}</p>}

            {multiUnit && (
              <button type="button" className="sn-btn sn-btn--secondary sn-btn--sm" onClick={add}>
                <Plus size={16} aria-hidden="true" /> Agregar unidad
              </button>
            )}
            {multiUnit && removed.length > 0 && (
              <p className={styles.note}>
                Las unidades con reservas activas no se pueden eliminar: si alguna las tiene, el guardado se detiene ahí y te avisa.
              </p>
            )}
          </>
        )}
      </FormSection>
    </FormDrawer>
  );
}
