import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { VegMark, StatusPill, EmptyState } from '../components/ui';
import {
  getOwnerRestaurant, saveOwnerRestaurant, toggleRestaurantOpen,
  getOwnerCategories, createCategory, deleteCategory,
  getOwnerMenuItems, createMenuItem, updateMenuItem, deleteMenuItem,
  getOwnerOrders, updateOrderStatus, getOwnerStats,
} from '../api/endpoints';
import { rupees, rupees2, errMsg, STATUS_LABEL } from '../utils';

const NEXT_STATUS = { PLACED: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY' };
const emptyItem = { name: '', description: '', price: '', categoryId: '', imageUrl: '', isVeg: true, isAvailable: true };

const OwnerDashboard = () => {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [restaurant, setRestaurant] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRestaurant = () => getOwnerRestaurant().then(setRestaurant).catch(() => setRestaurant(null));

  useEffect(() => {
    Promise.all([loadRestaurant(), getOwnerStats().then(setStats).catch(() => {})])
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container py-5 text-center text-muted">Loading dashboard…</div>;

  if (!restaurant) return <div className="container py-4"><RestaurantForm onSaved={() => { loadRestaurant(); }} /></div>;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h3 className="mb-0">{restaurant.name}</h3>
          <span className={`fd-pill ${restaurant.isApproved ? 'status-DELIVERED' : 'status-PLACED'}`}>
            {restaurant.isApproved ? 'Approved' : 'Pending admin approval'}
          </span>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="text-muted small">Restaurant is</span>
          <button className={`btn btn-sm ${restaurant.isOpen ? 'btn-brand' : 'btn-outline-secondary'}`}
                  onClick={async () => { const r = await toggleRestaurantOpen(!restaurant.isOpen); setRestaurant(r); }}>
            {restaurant.isOpen ? 'Open' : 'Closed'}
          </button>
        </div>
      </div>

      <ul className="nav nav-pills mb-4 gap-2">
        {['overview', 'menu', 'orders', 'settings'].map((t) => (
          <li className="nav-item" key={t}>
            <button className={`nav-link ${tab === t ? 'active' : ''}`}
                    style={tab === t ? { background: 'var(--orange)' } : { color: 'var(--ink-2)' }}
                    onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          </li>
        ))}
      </ul>

      {tab === 'overview' && stats && (
        <div className="row g-3">
          <Stat label="Today's orders" value={stats.todayOrders} />
          <Stat label="Total orders" value={stats.totalOrders} />
          <Stat label="Active orders" value={stats.activeOrders} />
          <Stat label="Revenue" value={rupees(stats.revenue)} />
          <Stat label="Avg rating" value={`★ ${Number(stats.avgRating).toFixed(1)}`} />
        </div>
      )}

      {tab === 'menu' && <MenuManager restaurant={restaurant} />}
      {tab === 'orders' && <OrdersManager />}
      {tab === 'settings' && <RestaurantForm existing={restaurant} onSaved={loadRestaurant} />}
    </div>
  );
};

const Stat = ({ label, value }) => (
  <div className="col-6 col-md-4 col-lg-2">
    <div className="fd-stat"><div className="value">{value}</div><div className="label">{label}</div></div>
  </div>
);

const RestaurantForm = ({ existing, onSaved }) => {
  const toast = useToast();
  const [f, setF] = useState(existing || {
    name: '', description: '', cuisineType: '', address: '', city: '', area: '',
    imageUrl: '', deliveryTimeMins: 30, costForTwo: 300,
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveOwnerRestaurant(f);
      toast.success(existing ? 'Restaurant updated' : 'Restaurant created — awaiting approval');
      onSaved();
    } catch (e) { toast.error(errMsg(e)); }
    finally { setBusy(false); }
  };

  return (
    <div className="fd-surface" style={{ maxWidth: 720 }}>
      <h5 className="mb-3">{existing ? 'Restaurant settings' : 'Set up your restaurant'}</h5>
      <form onSubmit={submit} className="row g-3">
        <div className="col-md-6"><label className="form-label">Name</label>
          <input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
        <div className="col-md-6"><label className="form-label">Cuisine type</label>
          <input className="form-control" value={f.cuisineType || ''} onChange={(e) => setF({ ...f, cuisineType: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Description</label>
          <input className="form-control" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Area</label>
          <input className="form-control" value={f.area || ''} onChange={(e) => setF({ ...f, area: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">City</label>
          <input className="form-control" value={f.city || ''} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        <div className="col-12"><label className="form-label">Image URL</label>
          <input className="form-control" value={f.imageUrl || ''} onChange={(e) => setF({ ...f, imageUrl: e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Delivery time (mins)</label>
          <input type="number" className="form-control" value={f.deliveryTimeMins || ''} onChange={(e) => setF({ ...f, deliveryTimeMins: +e.target.value })} /></div>
        <div className="col-md-6"><label className="form-label">Cost for two (₹)</label>
          <input type="number" className="form-control" value={f.costForTwo || ''} onChange={(e) => setF({ ...f, costForTwo: +e.target.value })} /></div>
        <div className="col-12"><button className="btn btn-brand" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
      </form>
    </div>
  );
};

const MenuManager = ({ restaurant }) => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [editing, setEditing] = useState(null); // item being edited or 'new'
  const [form, setForm] = useState(emptyItem);

  const load = () => {
    getOwnerCategories().then(setCategories).catch(() => {});
    getOwnerMenuItems().then(setItems).catch(() => {});
  };
  useEffect(load, []);

  const addCat = async () => {
    if (!newCat.trim()) return;
    try { await createCategory({ name: newCat.trim(), sortOrder: categories.length }); setNewCat(''); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const startNew = () => { setForm({ ...emptyItem, categoryId: categories[0]?.id || '' }); setEditing('new'); };
  const startEdit = (it) => { setForm({ ...it, price: String(it.price), categoryId: it.categoryId || '' }); setEditing(it.id); };

  const saveItem = async (e) => {
    e.preventDefault();
    const payload = { ...form, price: form.price, categoryId: form.categoryId || null };
    try {
      if (editing === 'new') await createMenuItem(payload);
      else await updateMenuItem(editing, payload);
      toast.success('Menu item saved');
      setEditing(null); load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const removeItem = async (id) => { try { await deleteMenuItem(id); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="row g-4">
      <div className="col-lg-4">
        <div className="fd-surface">
          <h6 className="mb-3">Categories</h6>
          {categories.map((c) => (
            <div key={c.id} className="d-flex justify-content-between align-items-center py-1">
              <span>{c.name}</span>
              <button className="btn btn-sm text-danger p-0" onClick={async () => { await deleteCategory(c.id); load(); }}>✕</button>
            </div>
          ))}
          <div className="input-group input-group-sm mt-2">
            <input className="form-control" placeholder="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <button className="btn btn-outline-brand" onClick={addCat}>Add</button>
          </div>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">Menu items ({items.length})</h5>
          <button className="btn btn-brand btn-sm" onClick={startNew} disabled={categories.length === 0}>+ Add item</button>
        </div>
        {categories.length === 0 && <p className="text-muted">Create a category first.</p>}

        {editing && (
          <form onSubmit={saveItem} className="fd-surface mb-3">
            <div className="row g-2">
              <div className="col-md-6"><input className="form-control" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="col-md-3"><input type="number" step="0.01" className="form-control" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
              <div className="col-md-3">
                <select className="form-select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="col-12"><input className="form-control" placeholder="Description" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="col-12"><input className="form-control" placeholder="Image URL" value={form.imageUrl || ''} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></div>
              <div className="col-auto form-check ms-2"><input className="form-check-input" type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} id="veg" /><label className="form-check-label" htmlFor="veg">Veg</label></div>
              <div className="col-auto form-check"><input className="form-check-input" type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} id="avail" /><label className="form-check-label" htmlFor="avail">Available</label></div>
              <div className="col-12">
                <button className="btn btn-brand btn-sm me-2">Save</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </div>
          </form>
        )}

        {items.map((it) => (
          <div key={it.id} className="fd-surface mb-2 d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <VegMark veg={it.isVeg} />
              <div>
                <div className="fw-semibold">{it.name} {!it.isAvailable && <span className="badge bg-secondary">Off</span>}</div>
                <div className="text-muted small">{rupees(it.price)}</div>
              </div>
            </div>
            <div>
              <button className="btn btn-sm btn-outline-brand me-2" onClick={() => startEdit(it)}>Edit</button>
              <button className="btn btn-sm btn-outline-danger" onClick={() => removeItem(it.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const OrdersManager = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const load = () => getOwnerOrders().then(setOrders).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 6000); // live incoming orders
    return () => clearInterval(t);
  }, []);

  const advance = async (o) => {
    const next = NEXT_STATUS[o.status];
    if (!next) return;
    try { await updateOrderStatus(o.id, next); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  if (orders.length === 0) return <EmptyState emoji="🧾" title="No orders yet" subtitle="Incoming orders will show up here live." />;

  return (
    <div>
      {orders.map((o) => (
        <div key={o.id} className="fd-surface mb-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <div className="fw-semibold">Order #{o.id} · {o.customerName}</div>
            <div className="text-muted small">{o.deliveryAddress}</div>
            <div className="text-muted small">{new Date(o.placedAt).toLocaleString()} · {rupees2(o.total)}</div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <StatusPill status={o.status} />
            {NEXT_STATUS[o.status] && (
              <button className="btn btn-sm btn-brand" onClick={() => advance(o)}>
                Mark {STATUS_LABEL[NEXT_STATUS[o.status]]}
              </button>
            )}
            {o.status === 'PLACED' && (
              <button className="btn btn-sm btn-outline-danger"
                      onClick={async () => { await updateOrderStatus(o.id, 'CANCELLED'); load(); }}>Reject</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default OwnerDashboard;
