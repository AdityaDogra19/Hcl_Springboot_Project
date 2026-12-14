import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyOrders, reviewOrder } from '../api/endpoints';
import { StatusPill, EmptyState } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { rupees2, errMsg } from '../utils';

const ReviewForm = ({ order, onDone }) => {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!rating) { toast.error('Pick a rating'); return; }
    setBusy(true);
    try {
      await reviewOrder(order.id, rating, comment);
      toast.success('Thanks for your review!');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 p-3 bg-brand-soft rounded">
      <div className="mb-2">Rate your order:</div>
      <div className="mb-2" style={{ fontSize: '1.5rem', cursor: 'pointer' }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <span key={s} onClick={() => setRating(s)} style={{ color: s <= rating ? '#fc8019' : '#ccc' }}>★</span>
        ))}
      </div>
      <textarea className="form-control mb-2" rows={2} placeholder="Write a comment (optional)"
                value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn btn-sm btn-brand" disabled={busy} onClick={submit}>Submit review</button>
    </div>
  );
};

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);

  const load = () => {
    setLoading(true);
    getMyOrders().then(setOrders).catch(() => setOrders([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading) return <div className="container py-5 text-center text-muted">Loading orders…</div>;

  if (orders.length === 0) {
    return (
      <div className="container py-5">
        <EmptyState emoji="📦" title="No orders yet" subtitle="Your past orders will appear here." />
        <div className="text-center"><Link to="/" className="btn btn-brand">Start ordering</Link></div>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: 820 }}>
      <h3 className="mb-4">My Orders</h3>
      {orders.map((o) => (
        <div key={o.id} className="fd-surface mb-3">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <div className="fw-bold fs-5">{o.restaurantName}</div>
              <div className="text-muted small">Order #{o.id} · {new Date(o.placedAt).toLocaleString()}</div>
            </div>
            <StatusPill status={o.status} />
          </div>
          <div className="d-flex justify-content-between align-items-center mt-3">
            <div className="fw-semibold">{rupees2(o.total)} · {o.paymentMethod}</div>
            <div className="d-flex gap-2">
              <Link to={`/orders/${o.id}`} className="btn btn-sm btn-outline-brand">Track / View</Link>
              {o.status === 'DELIVERED' && !o.reviewed && (
                <button className="btn btn-sm btn-brand"
                        onClick={() => setReviewing(reviewing === o.id ? null : o.id)}>
                  {reviewing === o.id ? 'Cancel' : 'Rate order'}
                </button>
              )}
              {o.reviewed && <span className="fd-pill status-DELIVERED align-self-center">Reviewed ✓</span>}
            </div>
          </div>
          {reviewing === o.id && <ReviewForm order={o} onDone={() => { setReviewing(null); load(); }} />}
        </div>
      ))}
    </div>
  );
};

export default MyOrders;
