import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { BASE_URL } from "../../Js/constants";
import { useFavoriteToggle } from "../../hooks/useFavoriteToggle";
import { formatRating, ratingCountLabel } from "../../Utils/rating";
import { formatCOP } from "../../constants/listingData";

export const HotelCard = ({ hotel }) => {
  const fav = useFavoriteToggle(hotel.hotSec);
  const [isHovered, setIsHovered] = useState(false);
  const [current, setCurrent] = useState(0);
  const [imgError, setImgError] = useState(false);
  const navigate = useNavigate();

  const { hotName, hotDescription, hotAddress, hotCost, hotelImagesUrl, categories } = hotel;

  // Mismo precio y formato que el panel y el detalle (antes: hotCost / 1000 en USD).
  const price = hotCost ? formatCOP(hotCost) : null;

  /*const images = Array.isArray(imageUrls.hotelImagesUrl) && imageUrls.hotelImagesUrl.length > 0
    ? imageUrls.hotelImagesUrl.map(url => url.startsWith("http") ? url : `${BASE_URL}${url}`)
    : ["/hotel-placeholder.svg"];*/

  const images = Array.isArray(hotelImagesUrl) && hotelImagesUrl.length > 0
    ? hotelImagesUrl
      .sort((a, b) => a.hotImgPri - b.hotImgPri)
      .map(img => img.hotImgUrl.startsWith("http") ? img.hotImgUrl : `${BASE_URL}${img.hotImgUrl}`)
    : ["/hotel-placeholder.svg"];

  const nextImg = (e) => { e.stopPropagation(); setCurrent(c => (c + 1) % images.length); };
  const prevImg = (e) => { e.stopPropagation(); setCurrent(c => (c - 1 + images.length) % images.length); };

  return (

    <article className="hotel-card" onClick={() => navigate(`/hoteles/${hotel.hotSec}`)} style={{ cursor: "pointer" }}>
      <div
        className="hotel-media"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <img
          src={imgError ? "/hotel-placeholder.svg" : images[current]}
          alt={hotName}
          loading="lazy"
          className="hotel-img"
          onError={() => setImgError(true)}
        />

        <button
          type="button"
          className={`bookmark${fav.active ? " is-active" : ""}`}
          aria-label={fav.active ? "Quitar de favoritos" : "Guardar en favoritos"}
          aria-pressed={fav.active}
          aria-busy={fav.busy}
          onClick={fav.toggle}
        >
          <Heart size={17} fill={fav.active ? "currentColor" : "none"} />
        </button>

        {/* Carousel — solo si hay más de 1 imagen */}
        {images.length > 1 && (
          <div className={`hotel-carousel-controls${isHovered ? " visible" : ""}`}>
            <button onClick={prevImg} className="carousel-btn" aria-label="Anterior">◀</button>
            <div className="carousel-dots">
              {images.map((_, i) => (
                <div key={i} className={`dot${i === current ? " active" : ""}`} />
              ))}
            </div>
            <button onClick={nextImg} className="carousel-btn" aria-label="Siguiente">▶</button>
          </div>
        )}

        <div className="media-overlay">
          <h4 className="hotel-name">{hotName}</h4>
          {price && <span className="price-badge">Desde {price}</span>}
        </div>
      </div>

      <div className="hotel-body">
        {hotDescription && <p className="hotel-desc">{hotDescription}</p>}

        <div className="hotel-meta">
          {/* HU #28: promedio y cantidad reales */}
          {hotel.ratingCount > 0 ? (
            <span className="rating" aria-label={`${formatRating(hotel.ratingAvg)} de 5, ${ratingCountLabel(hotel.ratingCount)}`}>
              <span className="rating-star" aria-hidden="true">★</span> {formatRating(hotel.ratingAvg)}
              <span className="rating-count" aria-hidden="true">({hotel.ratingCount})</span>
            </span>
          ) : (
            <span className="rating rating--new">Sin valoraciones</span>
          )}
          {categories?.filter(cat => cat.catEst === "A").map(cat => (
            <span key={cat.catSec} className="tag">{cat.catName}</span>
          ))}
        </div>

        <div className="hotel-footer">
          <span className="hotel-location">
            <span className="loc-icon">📍</span>
            {hotAddress}
          </span>
          <button className="btn-book" onClick={(e) => { e.stopPropagation(); navigate(`/hoteles/${hotel.hotSec}`); }}>Book now</button>
        </div>
      </div>
    </article>
  );
};