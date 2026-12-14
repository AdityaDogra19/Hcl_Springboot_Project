import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { StatusPill, EmptyState } from '../components/ui';
import {
  getAdminStats, getAdminRestaurants, approveRestaurant, rejectRestaurant,
  getAdminUsers, getAdminOrders,
} from '../api/endpoints';
import { rupees, rupees2, errMsg } from '../utils';

const AdminDashboard = () => {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  const load = () => {
    getAdminStats().then(setStats).catch(() => {});
    getAdminRestaurants().then(setRestaurants).catch(() => {});
    getAdminUsers().then(setUsers).catch(() => {});
    getAdminOrders().then(setOrders).catch(() => {});
  };
  useEffect(load, []);

  const act = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="container py-4">
      <h3 className="mb-4">Admin Dashboard</h3>

      <div className="row g-3 mb-4">
        <Stat label="Users" value={stats?.totalUsers ?? '—'} />
        <Stat label="Restaurants" value={stats?.totalRestaurants ?? '—'} />
        <Stat label="Orders" value={stats?.totalOrders ?? '—'} />
        <Stat label="Pending approvals" value={stats?.pendingApprovals ?? '—'} />
        <Stat label="Revenue" value={stats ? rupees(stats.revenue) : '—'} />
      </div>

      <ul className="nav nav-pills mb-4 gap-2">
        {['overview', 'restaurants', 'users', 'orders'].map((t) => (
          <li className="nav-item" key={t}>
            <button className={`nav-link ${tab === t ? 'active' : ''}`}
                    style={tab === t ? { background: 'var(--orange)' } : { color: 'var(--ink-2)' }}
                    onClick={() => setTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          </li>
        ))}
      </ul>

      {(tab === 'overview' || tab === 'restaurants') && (
        <>
          <h5 className="fd-section-title">Restaurants</h5>
          {restaurants.length === 0 && <EmptyState emoji="🏪" title="No restaurants" />}
          {restaurants.map((r) => (
            <div key={r.id} className="fd-surface mb-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <div className="fw-semibold">{r.name} <span className="text-muted small">· {r.cuisineType} · {r.city}</span></div>
                <div className="text-muted small">★ {Number(r.rating).toFixed(1)} · ₹{r.costForTwo} for two</div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className={`fd-pill ${r.isApproved ? 'status-DELIVERED' : 'status-PLACED'}`}>
                  {r.isApproved ? 'Approved' : 'Pending'}
                </span>
                {!r.isApproved
                  ? <button className="btn btn-sm btn-brand" onClick={() => act(() => approveRestaurant(r.id), 'Approved')}>Approve</button>
                  : <button className="btn btn-sm btn-outline-danger" onClick={() => act(() => rejectRestaurant(r.id), 'Unapproved')}>Revoke</button>}
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'users' && (
        <div className="fd-surface">
          <table className="table mb-0">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}><td>{u.fullName}</td><td>{u.email}</td><td>{u.phone || '—'}</td>
                  <td><span className="fd-pill bg-brand-soft text-brand">{u.role}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <>
          {orders.length === 0 && <EmptyState emoji="🧾" title="No orders" />}
          {orders.map((o) => (
            <div key={o.id} className="fd-surface mb-2 d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">#{o.id} · {o.restaurantName}</div>
                <div className="text-muted small">{o.customerName} · {new Date(o.placedAt).toLocaleString()} · {rupees2(o.total)}</div>
              </div>
              <StatusPill status={o.status} />
            </div>
          ))}
        </>
      )}
    </div>
  );
};

const Stat = ({ label, value }) => (
  <div className="col-6 col-md-4 col-lg-2">
    <div className="fd-stat"><div className="value">{value}</div><div className="label">{label}</div></div>
  </div>
);

export default AdminDashboard;
