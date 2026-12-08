import { ExternalLink, MapPin } from "lucide-react";
import styles from "./HotelLocation.module.css";

/**
 * Sección Ubicación del detalle del alojamiento (Fase 5 — 5.9 y 5.10).
 * Muestra dirección completa (dirección, ciudad, departamento y país), enlace externo y mapa embebido.
 */
export const HotelLocation = ({ hotel }) => {
  const address = hotel?.location?.address || hotel?.address || "";
  const city = hotel?.location?.city || hotel?.city?.citName || "";
  const department = hotel?.location?.department || "";
  const country = hotel?.location?.country || "";

  const regionParts = [city, department, country].filter(Boolean);
  const fullAddressParts = [address, ...regionParts].filter(Boolean);
  if (fullAddressParts.length === 0) return null;

  const fullAddress = fullAddressParts.join(", ");
  const query = encodeURIComponent([hotel?.name, ...fullAddressParts].filter(Boolean).join(", "));
  const mapsEmbedUrl = `https://www.google.com/maps?q=${query}&output=embed`;
  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;

  return (
    <section id="ubicacion" className={styles.locationSection} aria-labelledby="hotel-location-title">
      <h2 id="hotel-location-title" className={styles.title}>
        Ubicación
      </h2>

      <div className={styles.card}>
        <div className={styles.infoRow}>
          <div className={styles.addressWrap}>
            <span className={styles.pinBadge} aria-hidden="true">
              <MapPin size={20} />
            </span>
            <div className={styles.addressTexts}>
              <p className={styles.fullAddress}>{fullAddress}</p>
              <dl className={styles.detailsList}>
                {address && (
                  <div className={styles.detailItem}>
                    <dt>Dirección</dt>
                    <dd>{address}</dd>
                  </div>
                )}
                {city && (
                  <div className={styles.detailItem}>
                    <dt>Ciudad</dt>
                    <dd>{city}</dd>
                  </div>
                )}
                {department && (
                  <div className={styles.detailItem}>
                    <dt>Departamento</dt>
                    <dd>{department}</dd>
                  </div>
                )}
                {country && (
                  <div className={styles.detailItem}>
                    <dt>País</dt>
                    <dd>{country}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <a
            href={mapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.mapsLink}
          >
            <span>Ver en Google Maps</span>
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>

        <div className={styles.mapFrameWrap}>
          <iframe
            title={`Mapa de ubicación de ${hotel?.name || "alojamiento"}`}
            src={mapsEmbedUrl}
            className={styles.mapFrame}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
};
