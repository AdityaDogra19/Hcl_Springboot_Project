import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { errMsg } from '../utils';

const DEMO = [
  { label: 'Customer', email: 'customer@fooddash.com', password: 'customer' },
  { label: 'Restaurant', email: 'owner@fooddash.com', password: 'owner' },
  { label: 'Delivery', email: 'delivery@fooddash.com', password: 'delivery' },
  { label: 'Admin', email: 'admin@fooddash.com', password: 'admin' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e, creds) => {
    if (e) e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const c = creds || { email, password };
      await login(c.email, c.password);
      navigate('/dashboard');
    } catch (err) {
      setError(errMsg(err) || 'Invalid credentials');
    } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 440 }}>
      <div className="fd-surface">
        <h3 className="mb-1">Welcome back 👋</h3>
        <p className="text-muted mb-4">Login to your FlashBite account</p>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <form onSubmit={(e) => submit(e)}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-brand w-100 py-2" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        </form>
        <p className="text-center mt-3 mb-0 text-muted">
          New here? <Link to="/register" className="text-brand fw-semibold">Create an account</Link>
        </p>
      </div>

      <div className="fd-surface mt-3">
        <div className="text-muted small mb-2">Quick demo login:</div>
        <div className="d-flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button key={d.label} className="btn btn-sm btn-outline-brand" disabled={busy}
                    onClick={() => submit(null, d)}>{d.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Login;
