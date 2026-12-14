import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { StatusPill, EmptyState } from '../components/ui';
import { getDeliveryQueue, acceptDelivery, updateDeliveryStatus, updateRiderLocation, getDeliveryStats, getRiderAvailability, setRiderAvailability } from '../api/endpoints';
import { rupees2, errMsg } from '../utils';

const DeliveryDashboard = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ delivered: 0, earnings: 0 });
  const [online, setOnline] = useState(true);
  const [otpInputs, setOtpInputs] = useState({});

  const load = () => {
    getDeliveryQueue().then(setOrders).catch(() => {});
    getDeliveryStats().then(setStats).catch(() => {});
    getRiderAvailability().then((res) => setOnline(!!res.available)).catch(() => {});
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, []);

  const act = async (fn, msg) => {
    try {
      await fn();
      if (msg) toast.success(msg);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const handlePickup = (o) => {
    const entered = (otpInputs[o.id] || '').trim();
    act(() => acceptDelivery(o.id, entered), 'Pickup verified! Order is out for delivery.');
  };

  const handleDeliver = (o) => {
    const entered = (otpInputs[o.id] || '').trim();
    act(() => updateDeliveryStatus(o.id, 'DELIVERED', entered), 'Delivery completed!');
  };

  const toggleAvailability = () => {
    const next = !online;
    act(() => setRiderAvailability(next).then(() => setOnline(next)), next ? 'You are now Online' : 'You are now Offline');
  };

  const handleUpdateLocation = (o) => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => act(() => updateRiderLocation(o.id, pos.coords.latitude, pos.coords.longitude), 'Location updated'),
      () => toast.error('Unable to access GPS location. Please allow location permissions.')
    );
  };

  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
  const historyOrders = orders.filter((o) => o.status === 'DELIVERED');

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h3 className="mb-0">FlashBite Rider Dashboard</h3>
        <button
          className={`btn btn-sm ${online ? 'btn-success' : 'btn-outline-secondary'}`}
          onClick={toggleAvailability}
        >
          {online ? '● Online & Accepting' : '○ Offline'}
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><div className="fd-stat"><div className="value">{stats.delivered}</div><div className="label">Delivered</div></div></div>
        <div className="col-6 col-md-3"><div className="fd-stat"><div className="value">₹{stats.earnings}</div><div className="label">Earnings</div></div></div>
        <div className="col-6 col-md-3"><div className="fd-stat"><div className="value">{orders.filter(o => o.status === 'READY').length}</div><div className="label">Available</div></div></div>
        <div className="col-6 col-md-3"><div className="fd-stat"><div className="value">{orders.filter(o => o.status === 'OUT_FOR_DELIVERY').length}</div><div className="label">In transit</div></div></div>
      </div>

      <h5 className="fd-section-title">Active Delivery Queue</h5>
      {!online && <div className="alert alert-secondary">You are currently offline. Switch to Online to accept new deliveries.</div>}
      {online && activeOrders.length === 0 && <EmptyState emoji="🛵" title="No active deliveries right now" subtitle="Ready orders will appear here." />}

      {online && activeOrders.map((o) => (
        <div key={o.id} className="fd-surface mb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <div className="fw-semibold">Order #{o.id} · {rupees2(o.total)}</div>
              <div className="text-muted small">📦 Pickup: {o.restaurantName}</div>
              <div className="text-muted small">📍 Drop: {o.deliveryAddress}</div>
              {o.estimatedDeliveryMinutes && (
                <div className="text-muted small">⏱ ETA: ~{o.estimatedDeliveryMinutes} mins</div>
              )}
              {o.riderLat != null && o.riderLng != null && (
                <div className="text-muted small">📡 Last GPS: {o.riderLat.toFixed(4)}, {o.riderLng.toFixed(4)}</div>
              )}
            </div>
            <StatusPill status={o.status} />
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 mt-3 pt-2 border-top">
            <input
              type="text"
              maxLength={4}
              className="form-control form-control-sm"
              style={{ width: 150 }}
              placeholder={o.status === 'READY' ? 'Enter Pickup OTP' : 'Enter Delivery OTP'}
              value={otpInputs[o.id] || ''}
              onChange={(e) => setOtpInputs({ ...otpInputs, [o.id]: e.target.value })}
            />
            {o.status === 'READY' && (
              <button className="btn btn-sm btn-brand" onClick={() => handlePickup(o)}>Verify & Pick Up</button>
            )}
            {o.status === 'OUT_FOR_DELIVERY' && (
              <>
                <button className="btn btn-sm btn-outline-brand" onClick={() => handleUpdateLocation(o)}>Update GPS</button>
                <button className="btn btn-sm btn-brand" onClick={() => handleDeliver(o)}>Verify & Deliver</button>
              </>
            )}
          </div>
        </div>
      ))}

      {historyOrders.length > 0 && (
        <>
          <h5 className="fd-section-title mt-4">Completed Deliveries</h5>
          {historyOrders.map((o) => (
            <div key={o.id} className="fd-surface mb-2 d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Order #{o.id} · {o.restaurantName}</div>
                <div className="text-muted small">{o.deliveryAddress}</div>
              </div>
              <div className="text-end">
                <StatusPill status={o.status} />
                <div className="text-muted small mt-1">{rupees2(o.total)}</div>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
};

export default DeliveryDashboard;
