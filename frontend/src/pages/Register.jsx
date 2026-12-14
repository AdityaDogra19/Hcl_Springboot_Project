import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { errMsg } from '../utils';

const ROLES = [
  { value: 'CUSTOMER', label: '🍽️ Customer — order food' },
  { value: 'RESTAURANT_OWNER', label: '🏪 Restaurant Owner — sell food' },
  { value: 'DELIVERY_PARTNER', label: '🛵 Delivery Partner — deliver orders' },
];

const Register = () => {
  const [formData, setFormData] = useState({
    fullName: '', email: '', password: '', phone: '', role: 'CUSTOMER',
  });
  const { register, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(formData);
      toast.success('Account created!');
      await login(formData.email, formData.password);
      navigate('/dashboard');
    } catch (err) {
      setError(errMsg(err) || 'Registration failed');
    } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <div className="fd-surface">
        <h3 className="mb-1">Create your account 🎉</h3>
        <p className="text-muted mb-4">Join FlashBite in seconds</p>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Full Name</label>
            <input type="text" name="fullName" className="form-control" onChange={change} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" name="email" className="form-control" onChange={change} required />
          </div>
          <div className="row">
            <div className="col-7 mb-3">
              <label className="form-label">Password</label>
              <input type="password" name="password" className="form-control" onChange={change} required />
            </div>
            <div className="col-5 mb-3">
              <label className="form-label">Phone</label>
              <input type="text" name="phone" className="form-control" onChange={change} />
            </div>
          </div>
          <div className="mb-4">
            <label className="form-label">I am a…</label>
            <select name="role" className="form-select" value={formData.role} onChange={change}>
              {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <button className="btn btn-brand w-100 py-2" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        </form>
        <p className="text-center mt-3 mb-0 text-muted">
          Already have an account? <Link to="/login" className="text-brand fw-semibold">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
