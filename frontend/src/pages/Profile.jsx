import { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getAddresses, createAddress, deleteAddress, getMyOrders } from '../api/endpoints';
import { errMsg } from '../utils';

const Profile = () => {
  const { user, role } = useContext(AuthContext);
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [form, setForm] = useState({ label: 'Home', fullAddress: '', city: '', pincode: '' });

  const load = () => {
    getAddresses().then(setAddresses).catch(() => {});
    if (role === 'CUSTOMER') {
      getMyOrders()
        .then((orders) => setDeliveredOrders(orders.filter((o) => o.status === 'DELIVERED')))
        .catch(() => {});
    }
  };
  useEffect(() => { load(); }, [role]);

  const add = async (e) => {
    e.preventDefault();
    if (!form.fullAddress.trim()) { toast.error('Address is required'); return; }
    try {
      await createAddress({ ...form, isDefault: addresses.length === 0 });
      setForm({ label: 'Home', fullAddress: '', city: '', pincode: '' });
      toast.success('Address added');
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const del = async (id) => {
    try { await deleteAddress(id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <h3 className="mb-4">My Profile</h3>

      <div className="fd-surface mb-4">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--orange-soft)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem' }}>
            {user?.fullName?.[0]?.toUpperCase() || '👤'}
          </div>
          <div>
            <div className="fw-bold fs-5">{user?.fullName}</div>
            <div className="text-muted">{user?.email}</div>
            <div className="text-muted small">{user?.phone || 'No phone'} · {role}</div>
          </div>
        </div>
      </div>

      {role === 'CUSTOMER' && (
        <div className="fd-surface mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h5 className="mb-0">⚡ FlashPoints Rewards</h5>
            <span className="fs-4 fw-bold text-brand">{user?.flashPoints ?? 0} pts</span>
          </div>
          <p className="text-muted small mb-3">
            Earn 1 FlashPoint for every ₹10 spent on delivered orders (minimum 5 pts per order).
          </p>
          {deliveredOrders.length === 0 ? (
            <div className="text-muted small">Complete an order to start earning FlashPoints!</div>
          ) : (
            <div>
              <div className="fw-semibold small mb-2">Recent Points Earned</div>
              {deliveredOrders.slice(0, 5).map((o) => {
                const pts = Math.max(5, Math.floor((o.total || 0) / 10));
                return (
                  <div key={o.id} className="d-flex justify-content-between py-1 small border-bottom">
                    <span>Order #{o.id} · {o.restaurantName}</span>
                    <span className="text-success fw-semibold">+{pts} pts</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="fd-surface">
        <h5 className="mb-3">Saved addresses</h5>
        {addresses.length === 0 && <p className="text-muted">No saved addresses yet.</p>}
        {addresses.map((a) => (
          <div key={a.id} className="d-flex justify-content-between align-items-center py-2 border-bottom">
            <div>
              <strong>{a.label}</strong>{a.isDefault && <span className="fd-pill status-DELIVERED ms-2">Default</span>}
              <div className="text-muted small">{a.fullAddress}{a.city ? `, ${a.city}` : ''} {a.pincode}</div>
            </div>
            <button className="btn btn-sm text-danger" onClick={() => del(a.id)}>Delete</button>
          </div>
        ))}

        <form onSubmit={add} className="row g-2 mt-3">
          <div className="col-md-3">
            <input className="form-control" placeholder="Label" value={form.label}
                   onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </div>
          <div className="col-md-9">
            <input className="form-control" placeholder="Full address" value={form.fullAddress}
                   onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} />
          </div>
          <div className="col-md-6">
            <input className="form-control" placeholder="City" value={form.city}
                   onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="col-md-4">
            <input className="form-control" placeholder="Pincode" value={form.pincode}
                   onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          </div>
          <div className="col-md-2">
            <button className="btn btn-brand w-100">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
