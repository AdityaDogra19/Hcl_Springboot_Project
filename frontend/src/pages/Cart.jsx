import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { VegMark, EmptyState } from '../components/ui';
import { getAddresses, createAddress, placeOrder } from '../api/endpoints';
import { rupees, rupees2, errMsg } from '../utils';

const Cart = () => {
  const { cart, updateQty, remove, clear, setCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddr, setSelectedAddr] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [payment, setPayment] = useState('COD');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    getAddresses().then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddr(String(def.id));
    }).catch(() => {});
  }, []);

  const empty = !cart.items || cart.items.length === 0;

  const addressText = () => {
    if (newAddr.trim()) return newAddr.trim();
    const a = addresses.find((x) => String(x.id) === selectedAddr);
    return a ? a.fullAddress : '';
  };

  const handlePlace = async () => {
    const addr = addressText();
    if (!addr) { toast.error('Please add a delivery address'); return; }
    setPlacing(true);
    try {
      if (newAddr.trim()) {
        await createAddress({ label: 'Home', fullAddress: newAddr.trim(), isDefault: addresses.length === 0 });
      }
      const res = await placeOrder(addr, payment);
      setCart({ items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, taxes: 0, total: 0, restaurantId: null, restaurantName: null });
      toast.success('Order placed! 🎉');
      navigate(`/orders/${res.order.id}`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setPlacing(false);
    }
  };

  if (empty) {
    return (
      <div className="container py-5">
        <EmptyState emoji="🛒" title="Your cart is empty" subtitle="Add items from a restaurant to get started." />
        <div className="text-center">
          <Link to="/" className="btn btn-brand">Browse restaurants</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <h3 className="mb-4">Checkout</h3>
      <div className="row g-4">
        {/* Items */}
        <div className="col-lg-7">
          <div className="fd-surface mb-4">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="mb-0">{cart.restaurantName}</h5>
              <button className="btn btn-sm btn-link text-danger text-decoration-none"
                      onClick={() => clear()}>Clear cart</button>
            </div>
            {cart.items.map((item) => (
              <div key={item.id} className="d-flex align-items-center justify-content-between py-3 border-bottom">
                <div className="d-flex align-items-center gap-2">
                  <VegMark veg={item.isVeg} />
                  <div>
                    <div className="fw-semibold">{item.name}</div>
                    <div className="text-muted small">{rupees(item.unitPrice)}</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <div className="fd-stepper">
                    <button onClick={() => updateQty(item.id, item.quantity - 1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.id, item.quantity + 1)}>+</button>
                  </div>
                  <div className="fw-semibold" style={{ minWidth: 70, textAlign: 'right' }}>
                    {rupees(item.unitPrice * item.quantity)}
                  </div>
                  <button className="btn btn-sm text-danger" onClick={() => remove(item.id)}>✕</button>
                </div>
              </div>
            ))}
          </div>

          {/* Address */}
          <div className="fd-surface mb-4">
            <h5 className="mb-3">Delivery address</h5>
            {addresses.length > 0 && (
              <div className="mb-3">
                {addresses.map((a) => (
                  <label key={a.id} className="d-block mb-2">
                    <input type="radio" name="addr" className="me-2"
                           checked={selectedAddr === String(a.id) && !newAddr}
                           onChange={() => { setSelectedAddr(String(a.id)); setNewAddr(''); }} />
                    <strong>{a.label || 'Address'}</strong> — {a.fullAddress}
                  </label>
                ))}
              </div>
            )}
            <input className="form-control" placeholder="Or type a new delivery address…"
                   value={newAddr} onChange={(e) => setNewAddr(e.target.value)} />
          </div>

          {/* Payment */}
          <div className="fd-surface">
            <h5 className="mb-3">Payment method</h5>
            <label className="d-block mb-2">
              <input type="radio" name="pay" className="me-2" checked={payment === 'COD'} onChange={() => setPayment('COD')} />
              Cash on Delivery
            </label>
            <label className="d-block">
              <input type="radio" name="pay" className="me-2" checked={payment === 'ONLINE'} onChange={() => setPayment('ONLINE')} />
              Pay Online (mock)
            </label>
          </div>
        </div>

        {/* Bill summary */}
        <div className="col-lg-5">
          <div className="fd-surface" style={{ position: 'sticky', top: 90 }}>
            <h5 className="mb-3">Bill details</h5>
            <div className="d-flex justify-content-between mb-2"><span>Item total</span><span>{rupees2(cart.subtotal)}</span></div>
            <div className="d-flex justify-content-between mb-2"><span>Delivery fee</span><span>{rupees2(cart.deliveryFee)}</span></div>
            <div className="d-flex justify-content-between mb-2"><span>Taxes (5%)</span><span>{rupees2(cart.taxes)}</span></div>
            <hr />
            <div className="d-flex justify-content-between fw-bold fs-5 mb-3"><span>To pay</span><span>{rupees2(cart.total)}</span></div>
            <button className="btn btn-brand w-100 py-2" disabled={placing} onClick={handlePlace}>
              {placing ? 'Placing order…' : `Place Order · ${rupees2(cart.total)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
