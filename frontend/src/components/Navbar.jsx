import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Navbar = () => {
  const { user, role, logout } = useContext(AuthContext);
  const { cart } = useCart();
  const navigate = useNavigate();

  const dashboardPath = {
    CUSTOMER: '/', RESTAURANT_OWNER: '/owner', DELIVERY_PARTNER: '/delivery', ADMIN: '/admin',
  }[role] || '/';

  return (
    <nav className="fd-nav">
      <div className="container d-flex align-items-center py-2" style={{ gap: 18 }}>
        <Link to="/" className="fd-brand">⚡ Flash<span>Bite</span></Link>

        <div className="ms-auto d-flex align-items-center" style={{ gap: 14 }}>
          {!user && (
            <>
              <Link to="/login" className="btn btn-sm btn-outline-brand">Login</Link>
              <Link to="/register" className="btn btn-sm btn-brand">Sign up</Link>
            </>
          )}

          {user && role === 'CUSTOMER' && (
            <>
              <Link to="/orders" className="text-decoration-none text-secondary fw-semibold d-none d-sm-inline">Orders</Link>
              <Link to="/profile" className="text-decoration-none text-secondary fw-semibold d-none d-sm-inline">Profile</Link>
              <Link to="/cart" className="position-relative text-decoration-none text-dark fw-semibold">
                🛒 Cart
                {cart.itemCount > 0 && <span className="fd-cart-badge">{cart.itemCount}</span>}
              </Link>
            </>
          )}

          {user && role !== 'CUSTOMER' && (
            <Link to={dashboardPath} className="text-decoration-none text-secondary fw-semibold">Dashboard</Link>
          )}

          {user && (
            <div className="d-flex align-items-center" style={{ gap: 10 }}>
              <span className="d-none d-md-inline text-muted small">Hi, {user.fullName?.split(' ')[0]}</span>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => { logout(); navigate('/'); }}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
