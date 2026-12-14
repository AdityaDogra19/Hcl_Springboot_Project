import { useEffect, useState, useCallback } from 'react';
import RestaurantCard from '../components/RestaurantCard';
import { CardSkeleton, EmptyState } from '../components/ui';
import { getRestaurants } from '../api/endpoints';
import { CUISINES } from '../utils';

const Home = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCuisine, setActiveCuisine] = useState(null);
  const [vegOnly, setVegOnly] = useState(false);
  const [minRating, setMinRating] = useState(false);
  const [sort, setSort] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (activeCuisine) params.cuisine = activeCuisine;
      if (vegOnly) params.vegOnly = true;
      if (minRating) params.minRating = 4.0;
      if (sort) params.sort = sort;
      setRestaurants(await getRestaurants(params));
    } catch {
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, [search, activeCuisine, vegOnly, minRating, sort]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div>
      {/* Hero */}
      <div className="fd-hero">
        <div className="container">
          <h1 className="mb-1">Order food you love 🍔</h1>
          <p className="mb-4" style={{ opacity: 0.92 }}>
            Discover the best restaurants near you — delivered fast.
          </p>
          <div className="row">
            <div className="col-lg-7">
              <div className="fd-search">
                <span className="ps-2 align-self-center" style={{ fontSize: '1.2rem' }}>🔍</span>
                <input
                  placeholder="Search for restaurants or dishes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container pb-5">
        {/* Cuisine chips */}
        <div className="d-flex gap-2 overflow-auto pb-2 mb-3">
          {CUISINES.map((c) => (
            <div
              key={c.label}
              className={`fd-chip ${activeCuisine === c.q ? 'active' : ''}`}
              onClick={() => setActiveCuisine(activeCuisine === c.q ? null : c.q)}
            >
              <span className="emoji">{c.emoji}</span>
              <span className="label">{c.label}</span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
          <button className={`btn btn-sm ${vegOnly ? 'btn-brand' : 'btn-outline-secondary'}`}
                  onClick={() => setVegOnly((v) => !v)}>
            🟢 Pure Veg
          </button>
          <button className={`btn btn-sm ${minRating ? 'btn-brand' : 'btn-outline-secondary'}`}
                  onClick={() => setMinRating((v) => !v)}>
            ★ Rating 4.0+
          </button>
          <select className="form-select form-select-sm w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="">Sort by: Relevance</option>
            <option value="rating">Rating (high to low)</option>
            <option value="deliveryTime">Delivery time</option>
            <option value="costLow">Cost (low to high)</option>
            <option value="costHigh">Cost (high to low)</option>
          </select>
          {(activeCuisine || vegOnly || minRating || sort || search) && (
            <button className="btn btn-sm btn-link text-decoration-none text-brand"
                    onClick={() => { setActiveCuisine(null); setVegOnly(false); setMinRating(false); setSort(''); setSearch(''); }}>
              Clear all
            </button>
          )}
        </div>

        <h4 className="fd-section-title">
          {loading ? 'Finding restaurants…' : `${restaurants.length} restaurants near you`}
        </h4>

        <div className="row g-4">
          {loading &&
            Array.from({ length: 8 }).map((_, i) => (
              <div className="col-sm-6 col-lg-4 col-xl-3" key={i}><CardSkeleton /></div>
            ))}

          {!loading && restaurants.length === 0 && (
            <div className="col-12">
              <EmptyState emoji="😔" title="No restaurants found" subtitle="Try clearing filters or a different search." />
            </div>
          )}

          {!loading &&
            restaurants.map((r) => (
              <div className="col-sm-6 col-lg-4 col-xl-3" key={r.id}>
                <RestaurantCard restaurant={r} />
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
