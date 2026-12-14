import { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRestaurant } from '../api/endpoints';
import { AuthContext } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { VegMark, RatingBadge, EmptyState } from '../components/ui';
import { rupees, errMsg } from '../utils';

const FALLBACK = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800';

const MenuItemRow = ({ item }) => {
  const { user, role } = useContext(AuthContext);
  const { cart, add, updateQty } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const line = cart.items?.find((c) => c.menuItemId === item.id);
  const qty = line?.quantity || 0;

  const handleAdd = async (delta) => {
    if (!user || role !== 'CUSTOMER') {
      toast.show('Please login as a customer to order');
      navigate('/login');
      return;
    }
    try {
      if (line) {
        await updateQty(line.id, qty + delta);
      } else {
        await add(item.id, 1);
        toast.success(`${item.name} added to cart`);
      }
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="fd-menu-item">
      <div className="info">
        <VegMark veg={item.isVeg} />
        <div className="name">{item.name}</div>
        <div className="price">{rupees(item.price)}</div>
        {item.description && <div className="desc">{item.description}</div>}
        {!item.isAvailable && <span className="badge bg-secondary mt-2">Unavailable</span>}
      </div>
      <div className="fd-menu-thumb-wrap">
        {item.imageUrl && (
          <img className="thumb mb-2" src={item.imageUrl} alt={item.name}
               onError={(e) => { e.target.style.display = 'none'; }} />
        )}
        {item.isAvailable && (
          qty > 0 ? (
            <div className="fd-stepper">
              <button onClick={() => handleAdd(-1)}>−</button>
              <span>{qty}</span>
              <button onClick={() => handleAdd(1)}>+</button>
            </div>
          ) : (
            <button className="fd-add-btn" onClick={() => handleAdd(1)}>Add +</button>
          )
        )}
      </div>
    </div>
  );
};

const RestaurantDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getRestaurant(id).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="container py-5 text-center text-muted">Loading menu…</div>;
  if (!data) return <div className="container py-5"><EmptyState emoji="🚫" title="Restaurant not found" /></div>;

  const r = data.restaurant;

  return (
    <div>
      {/* Banner */}
      <div style={{ position: 'relative', height: 240, overflow: 'hidden' }}>
        <img src={r.imageUrl || FALLBACK} alt={r.name}
             style={{ width: '100%', height: '100%', objectFit: 'cover' }}
             onError={(e) => { e.target.src = FALLBACK; }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }} />
        <div className="container" style={{ position: 'absolute', bottom: 18, left: 0, right: 0 }}>
          <h1 className="text-white mb-1">{r.name}</h1>
          <p className="text-white mb-0" style={{ opacity: 0.9 }}>{r.cuisineType} · {r.area}, {r.city}</p>
        </div>
      </div>

      <div className="container py-4">
        <div className="fd-surface d-flex flex-wrap gap-4 mb-4 align-items-center">
          <div><RatingBadge rating={r.rating} count={r.ratingCount} /> <span className="text-muted small ms-1">{r.ratingCount || 0} ratings</span></div>
          <div className="text-muted">🕒 {r.deliveryTimeMins} mins</div>
          <div className="text-muted">₹{r.costForTwo} for two</div>
          <div>{r.isOpen ? <span className="fd-pill status-DELIVERED">Open now</span> : <span className="fd-pill status-CANCELLED">Closed</span>}</div>
          {r.description && <div className="text-muted w-100">{r.description}</div>}
        </div>

        <div className="row">
          <div className="col-lg-8">
            <h4 className="fd-section-title">Menu</h4>
            {data.menu.length === 0 && <EmptyState emoji="🍽️" title="No menu yet" subtitle="This restaurant hasn't added dishes." />}
            {data.menu.map((group, gi) => (
              <div key={gi} className="mb-4">
                <h5 className="mb-1">{group.category.name} <span className="text-muted small">({group.items.length})</span></h5>
                {group.items.map((item) => <MenuItemRow key={item.id} item={item} />)}
              </div>
            ))}
          </div>

          <div className="col-lg-4">
            {data.reviews?.length > 0 && (
              <div className="fd-surface">
                <h5 className="mb-3">Reviews</h5>
                {data.reviews.slice(0, 6).map((rev) => (
                  <div key={rev.id} className="mb-3 pb-3 border-bottom">
                    <div className="d-flex justify-content-between">
                      <strong>{rev.customerName || 'Customer'}</strong>
                      <span className="fd-rating">★ {rev.rating}</span>
                    </div>
                    {rev.comment && <div className="text-muted small mt-1">{rev.comment}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantDetail;
