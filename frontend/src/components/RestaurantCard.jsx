import { useNavigate } from 'react-router-dom';
import { RatingBadge } from './ui';

const FALLBACK = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800';

const RestaurantCard = ({ restaurant }) => {
  const navigate = useNavigate();
  const r = restaurant;
  const closed = r.isOpen === false;

  return (
    <div className="fd-card" onClick={() => navigate(`/restaurant/${r.id}`)}>
      <div className="fd-card-media">
        <img className="fd-card-img" src={r.imageUrl || FALLBACK} alt={r.name}
             onError={(e) => { e.target.src = FALLBACK; }} />
        {closed && <div className="fd-badge-closed">CLOSED</div>}
      </div>
      <div className="fd-card-body">
        <div className="d-flex justify-content-between align-items-start">
          <h5 className="mb-0">{r.name}</h5>
          <RatingBadge rating={r.rating} count={r.ratingCount} />
        </div>
        <div className="cuisine">{r.cuisineType}{r.area ? ` · ${r.area}` : ''}</div>
        <div className="meta">
          <span>🕒 {r.deliveryTimeMins} mins</span>
          <span>₹{r.costForTwo} for two</span>
        </div>
      </div>
    </div>
  );
};

export default RestaurantCard;
