import { BadgeCheck, BedDouble, Check } from "lucide-react";
import { listing } from "../../constants/listingData";
import styles from "./ListingContent.module.css";

export const ListingContent = ({ hotel }) => {
  const activeFeatures = (hotel?.features ?? []).filter((fea) => fea.feaEst === "A");
  const amenities = activeFeatures.length > 0
    ? activeFeatures.map((fea) => ({ id: fea.feaSec, label: fea.feaName }))
    : listing.amenities.map((a) => ({ id: a, label: a }));

  return (
    <div className={styles.content}>
      {/* About */}
      <section id="resumen" className={styles.card} aria-labelledby="hotel-about-title">
        <div className={styles.cardHead}>
          <h2 id="hotel-about-title" className={styles.sectionTitle}>
            Sobre este alojamiento
          </h2>
        </div>

        {hotel?.description ? (
          <div className={styles.aboutText}>
            <p>{hotel.description}</p>
          </div>
        ) : (
          <div className={styles.aboutText}>
            <p>
              Disfruta de una experiencia exclusiva en este loft arquitectónico
              completamente renovado, ubicado en una calle tranquila y arborizada
              del corazón bohemio de Chapinero. Diseñado pensando en nómadas
              digitales y viajeros exigentes, cuenta con luz natural durante todo
              el día, detalles rústicos en ladrillo a la vista y comodidades de
              primer nivel.
            </p>
            <p>
              A pasos de los mejores restaurantes de la Zona G, galerías de arte y
              cafeterías de especialidad de Bogotá. Relájate en la terraza privada
              con un café recién tostado mientras disfrutas del clima de la
              capital.
            </p>
          </div>
        )}
      </section>

      {/* Amenities */}
      <section id="amenidades" className={styles.card} aria-labelledby="hotel-amenities-title">
        <div className={styles.cardHead}>
          <h2 id="hotel-amenities-title" className={styles.sectionTitle}>
            Lo que este alojamiento ofrece
          </h2>
          <span className={styles.verifiedBadge}>
            <BadgeCheck size={14} aria-hidden="true" />
            Verificado SweetNest
          </span>
        </div>

        <ul className={styles.amenitiesList}>
          {amenities.map((item) => (
            <li key={item.id} className={styles.amenityItem}>
              <span className={styles.amenityIcon} aria-hidden="true">
                <Check size={14} />
              </span>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Where you sleep */}
      <section className={styles.card} aria-labelledby="hotel-sleep-title">
        <div className={styles.cardHead}>
          <h2 id="hotel-sleep-title" className={styles.sectionTitle}>
            ¿Dónde vas a dormir?
          </h2>
        </div>

        <div className={styles.sleepRow}>
          <span className={styles.bedBadge} aria-hidden="true">
            <BedDouble size={20} />
          </span>
          <div className={styles.sleepBody}>
            <h3 className={styles.sleepTitle}>Habitación Principal</h3>
            <p className={styles.sleepDesc}>
              1 cama Queen size con sábanas de 400 hilos y edredón nórdico
              hipoalergénico.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
