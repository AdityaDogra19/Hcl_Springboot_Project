import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrder } from '../api/endpoints';
import { StatusStepper, StatusPill, EmptyState } from '../components/ui';
import { rupees2 } from '../utils';

const fmtTime = (ts) => (ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null);

const OrderTracking = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const timer = useRef(null);

  useEffect(() => {
    let mounted = true;
    const fetch = async () => {
      try {
        const res = await getOrder(id);
        if (mounted) setData(res);
      } catch { /* ignore */ }
      finally { if (mounted) setLoading(false); }
    };
    fetch();
    timer.current = setInterval(fetch, 4000);
    return () => { mounted = false; clearInterval(timer.current); };
  }, [id]);

  if (loading) return <div className="container py-5 text-center text-muted">Loading order…</div>;
  if (!data) return <div className="container py-5"><EmptyState emoji="🚫" title="Order not found" /></div>;

  const o = data.order;
  const terminal = o.status === 'DELIVERED' || o.status === 'CANCELLED';

  const timeline = [
    { label: 'Order Placed', time: o.placedAt },
    { label: 'Accepted by Restaurant', time: o.acceptedAt },
    { label: 'Preparing Food', time: o.preparingAt },
    { label: 'Ready for Pickup', time: o.readyAt },
    { label: 'Picked Up by Rider', time: o.pickedUpAt },
    { label: 'Delivered', time: o.deliveredAt },
  ];

  return (
    <div className="container py-4" style={{ maxWidth: 820 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="mb-0">Order #{o.id}</h3>
        <StatusPill status={o.status} />
      </div>

      <div className="fd-surface mb-4">
        <div className="mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <div className="fw-bold fs-5">{o.restaurantName}</div>
            <div className="text-muted small">{o.status === 'DELIVERED' ? 'Delivered' : 'Delivering'} to: {o.deliveryAddress}</div>
          </div>
          <div className="text-end">
            {!terminal && <span className="text-brand fw-semibold d-block">● Live</span>}
            {o.estimatedDeliveryMinutes && !terminal && (
              <span className="badge bg-light text-dark border mt-1">
                ETA: ~{o.estimatedDeliveryMinutes} mins {o.estimatedDeliveryAt ? `(${fmtTime(o.estimatedDeliveryAt)})` : ''}
              </span>
            )}
          </div>
        </div>

        <StatusStepper status={o.status} />

        <div className="text-center mt-4 text-muted">
          {o.status === 'PLACED' && 'Waiting for the restaurant to accept your order…'}
          {o.status === 'ACCEPTED' && 'Restaurant accepted your order.'}
          {(o.status === 'PREPARING' || o.status === 'READY') && 'Your food is being prepared 👨‍🍳'}
          {o.status === 'OUT_FOR_DELIVERY' && 'Your order is on the way 🛵'}
          {o.status === 'DELIVERED' && 'Delivered. Enjoy your meal! 🎉'}
        </div>

        {!terminal && o.deliveryOtp && (
          <div className="alert alert-warning mt-3 mb-0 d-flex justify-content-between align-items-center">
            <span>Share this <strong>Delivery OTP</strong> with your rider upon arrival:</span>
            <span className="fs-5 fw-bold tracking-wide">{o.deliveryOtp}</span>
          </div>
        )}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="fd-surface h-100">
            <h5 className="mb-3">Order Timeline</h5>
            {timeline.map((step) => (
              <div key={step.label} className="d-flex justify-content-between py-1 small border-bottom">
                <span className={step.time ? 'fw-semibold' : 'text-muted'}>{step.time ? '✓ ' : '○ '}{step.label}</span>
                <span className="text-muted">{fmtTime(step.time) || '—'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="col-md-6">
          <div className="fd-surface h-100">
            <h5 className="mb-3">Rider & Live Location</h5>
            {o.deliveryPartnerId ? (
              <>
                <div className="mb-2"><strong>Assigned Rider ID:</strong> #{o.deliveryPartnerId}</div>
                {o.riderLat != null && o.riderLng != null ? (
                  <div className="small text-muted">
                    <div>📍 Lat: {o.riderLat.toFixed(4)}, Lng: {o.riderLng.toFixed(4)}</div>
                    {o.riderLocationUpdatedAt && <div>Last updated: {fmtTime(o.riderLocationUpdatedAt)}</div>}
                  </div>
                ) : (
                  <div className="small text-muted">Waiting for rider GPS update…</div>
                )}
              </>
            ) : (
              <div className="text-muted small">Rider will be assigned once your order is ready.</div>
            )}
          </div>
        </div>
      </div>

      <div className="fd-surface">
        <h5 className="mb-3">Order summary</h5>
        {data.items.map((it) => (
          <div key={it.id} className="d-flex justify-content-between py-2 border-bottom">
            <span>{it.name} × {it.quantity}</span>
            <span>{rupees2(it.unitPrice * it.quantity)}</span>
          </div>
        ))}
        <div className="d-flex justify-content-between mt-3"><span>Item total</span><span>{rupees2(o.subtotal)}</span></div>
        <div className="d-flex justify-content-between"><span>Delivery fee</span><span>{rupees2(o.deliveryFee)}</span></div>
        <div className="d-flex justify-content-between"><span>Taxes</span><span>{rupees2(o.taxes)}</span></div>
        <div className="d-flex justify-content-between fw-bold fs-5 mt-2"><span>Total ({o.paymentMethod})</span><span>{rupees2(o.total)}</span></div>
      </div>

      <div className="text-center mt-4">
        <Link to="/orders" className="btn btn-outline-brand me-2">My Orders</Link>
        <Link to="/" className="btn btn-brand">Order more</Link>
      </div>
    </div>
  );
};

export default OrderTracking;
