import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { findByHotel } from "../services/hotelServices/hotelService";
import { HotelCard } from "../components/Hotel/HotelCard";
import { HotelFilters } from "../components/Hotel/HotelFilters";
import "../components/Hotel/HotelComponent.css";
import background from "../assets/jpg/background.jpg";

const HotelSearchPage = () => {
    const [searchParams] = useSearchParams();

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [filters, setFilters] = useState({
        citName: searchParams.get("citName") || "",
        startDate: searchParams.get("startDate") || "",
        endDate: searchParams.get("endDate") || "",
        minCost: null,
        maxCost: null,
        categoryIds: [],
    });

    const size = 10;
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const load = async () => {
        setLoading(true);
        setError(null);

        try {
            const res = await findByHotel(page, size, filters);
            setData(res?.content ?? []);
            setTotalPages(res?.totalPages ?? 0);
        } catch {
            setData([]);
            setTotalPages(0);
            setError("No pudimos cargar los alojamientos. Intentá de nuevo.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, filters]);

    const handleFiltersSearch = (newFilters) => {
        setPage(0);
        setFilters(newFilters);
    };

    return (
        <div className="hotel-results-wrapper">
            <div
                className="hotel-results-hero"
                style={{ backgroundImage: `url(${background})` }}
            >
                <HotelFilters
                    onSearch={handleFiltersSearch}
                    initialCitName={filters.citName}
                    initialStartDate={filters.startDate}
                    initialEndDate={filters.endDate}
                />
            </div>

            <div className="hoteles">
                {loading ? (
                    <div className="cn-state cn-loading" role="status">
                        Cargando alojamientos…
                    </div>
                ) : error ? (
                    <div className="cn-state cn-error" role="alert">
                        <p className="cn-state__text">{error}</p>
                        <button type="button" className="btn btn-primary" onClick={load}>
                            Reintentar
                        </button>
                    </div>
                ) : data.length === 0 ? (
                    <div className="cn-state cn-empty">
                        No encontramos alojamientos para tu búsqueda.
                    </div>
                ) : (
                    <>
                        <div className="hotel-grid">
                            {data.map((h) => (
                                <HotelCard key={h.hotSec} hotel={h} />
                            ))}
                        </div>

                        <div className="pagination">
                            <button className="btnLeft" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                                Anterior
                            </button>
                            <span>Página {page + 1} de {Math.max(totalPages, 1)}</span>
                            <button className="btnRight" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                                Siguiente
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default HotelSearchPage;