import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Star, Share2, Heart, ChevronLeft, MapPin } from "lucide-react";
import { formatRating, ratingCountLabel } from "../Utils/rating";
import { findDetailById } from "../services/hotelServices/hotelService";
import { PhotoGallery } from "../components/HotelDetail/PhotoGallery";
import { BookingCard } from "../components/HotelDetail/BookingCard";
import { ListingContent } from "../components/HotelDetail/ListingContent";
import { ShareModal } from "../components/HotelDetail/ShareModal";
import { HotelLocation } from "../components/HotelDetail/HotelLocation";
import { HotelPolicies } from "../components/HotelDetail/HotelPolicies";
import { HotelReviews } from "../components/HotelDetail/Reviews/HotelReviews";
import { useFavoriteToggle } from "../hooks/useFavoriteToggle";
import styles from "./HotelDetailPage.module.css";

const HotelDetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const fav = useFavoriteToggle(id);

  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  // Se llena cuando el usuario guarda una reseña: el promedio nuevo se ve al instante en el encabezado y el BookingCard
  const [ratingOverride, setRatingOverride] = useState(null);
  const rating = ratingOverride?.id === id
    ? ratingOverride
    : { ratingAvg: hotel?.ratingAvg ?? 0, ratingCount: hotel?.ratingCount ?? 0 };

  const scrollToSection = (sectionId) => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await findDetailById(id);
        setHotel(res.data);
      } catch (err) {
        console.log("Error al cargar el detalle del hotel:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.skeletonWrap} role="status" aria-live="polite" aria-label="Cargando detalle del alojamiento">
            <div className={styles.skeletonBar} />
            <div className={styles.skeletonTitle} />
            <div className={styles.skeletonGallery} />
            <div className={styles.skeletonColumns}>
              <div className={styles.skeletonMain} />
              <div className={styles.skeletonSide} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.stateCard}>
            <p className={styles.stateMsg}>No se pudo cargar el detalle del alojamiento.</p>
            <button type="button" className={styles.backBtn} onClick={() => navigate(-1)}>
              <ChevronLeft size={16} />
              Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeCategories = (hotel.categories ?? []).filter((cat) => cat.catEst === "A");
  const locationLabel = [
    hotel.location?.address ?? hotel.address,
    hotel.location?.city ?? hotel.city?.citName,
    hotel.location?.department,
    hotel.location?.country,
  ]
    .filter(Boolean)
    .join(", ");
  const cityCrumb = hotel.location?.city ?? hotel.city?.citName;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Top bar: back + breadcrumb + share/save actions */}
        <div className={styles.topBar}>
          <div className={styles.breadcrumb}>
            <button type="button" className={styles.backBtn} onClick={() => navigate(-1)}>
              <ChevronLeft size={16} />
              Volver
            </button>
            {cityCrumb && (
              <>
                <span className={styles.crumbSep} aria-hidden="true">/</span>
                <span className={styles.crumbText}>{cityCrumb}</span>
              </>
            )}
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.actionBtn} onClick={() => setShareOpen(true)}>
              <Share2 size={15} />
              <span>Compartir</span>
            </button>
            <button
              type="button"
              className={`${styles.actionBtn} ${fav.active ? styles.actionBtnActive : ""}`}
              aria-pressed={fav.active}
              aria-busy={fav.busy}
              onClick={fav.toggle}
            >
              <Heart size={15} fill={fav.active ? "currentColor" : "none"} />
              <span>{fav.active ? "Guardado" : "Guardar"}</span>
            </button>
          </div>
        </div>

        {/* Title & compact metadata header */}
        <header className={styles.header}>
          <div className={styles.headerMain}>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{hotel.name}</h1>
              {activeCategories.length > 0 && (
                <div className={styles.categoryPills} aria-label="Categorías">
                  {activeCategories.map((cat) => (
                    <span key={cat.catSec} className={styles.categoryPill}>
                      {cat.catName}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.meta}>
              {/* HU #28: promedio real; lleva a la sección de valoraciones */}
              <button type="button" className={styles.ratingBadge} onClick={() => scrollToSection("resenas")}>
                <Star size={14} className={styles.starIcon} />
                {rating.ratingCount > 0 ? (
                  <>
                    <span className={styles.ratingNum}>{formatRating(rating.ratingAvg)}</span>
                    <span className={styles.ratingCount}>({ratingCountLabel(rating.ratingCount)})</span>
                  </>
                ) : (
                  <span className={styles.ratingCount}>Sin valoraciones</span>
                )}
              </button>

              {locationLabel && (
                <>
                  <span className={styles.metaDot} aria-hidden="true">·</span>
                  <button type="button" className={styles.location} onClick={() => scrollToSection("ubicacion")}>
                    <MapPin size={14} aria-hidden="true" />
                    <span>{locationLabel}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Photo gallery */}
        <PhotoGallery hotel={hotel} />

        {/* Compact section navigation bar */}
        <nav className={styles.sectionNav} aria-label="Secciones del alojamiento">
          <button type="button" className={styles.sectionNavBtn} onClick={() => scrollToSection("resumen")}>
            Resumen
          </button>
          <button type="button" className={styles.sectionNavBtn} onClick={() => scrollToSection("amenidades")}>
            Amenidades
          </button>
          <button type="button" className={styles.sectionNavBtn} onClick={() => scrollToSection("ubicacion")}>
            Ubicación
          </button>
          <button type="button" className={styles.sectionNavBtn} onClick={() => scrollToSection("resenas")}>
            Valoraciones
          </button>
          <button type="button" className={styles.sectionNavBtn} onClick={() => scrollToSection("politicas")}>
            Políticas
          </button>
        </nav>

        {/* Two-column layout: main details + map beside sticky booking card */}
        <div className={styles.layout}>
          <div className={styles.mainContent}>
            <ListingContent hotel={hotel} />
            {/* Ubicación completa (Fase 5 — 5.10): dirección, ciudad, departamento, país y mapa */}
            <HotelLocation hotel={hotel} />
          </div>
          <aside className={styles.sidebar}>
            <BookingCard key={id} hotSec={id} hotelName={hotel.name} rating={rating} />
          </aside>
        </div>

        {/* Valoraciones (HU #28): ancho completo debajo del layout principal */}
        <HotelReviews key={id} hotSec={id} onSummaryChange={(s) => setRatingOverride({ ...s, id })} />

        {/* Políticas (HU #26): ancho completo */}
        <HotelPolicies policies={hotel.policies} />
      </div>

      {/* key: si cambia el hotel, el mensaje por defecto se rearma */}
      <ShareModal
        key={id}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        hotel={hotel}
        url={`${window.location.origin}/hoteles/${id}`}
      />
    </div>
  );
};

export default HotelDetailPage;
