import { useCallback, useEffect, useState } from 'react';
import { request } from './api.js';
import AdminProducts from './AdminProducts.jsx';
import AdminEnquiries from './AdminEnquiries.jsx';

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('adminToken') ?? '');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('products');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const call = useCallback((url, method = 'GET', body) => request(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }), [token]);

  const load = useCallback(async () => {
    const [products, enquiries] = await Promise.all([call('/api/products'), call('/api/enquiries')]);
    setData({ products, enquiries });
    sessionStorage.setItem('adminToken', token);
  }, [call, token]);

  // Stay signed in after a page refresh.
  useEffect(() => {
    if (sessionStorage.getItem('adminToken')) load().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Runs a change, then reloads. Returns true on success.
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('adminToken');
    setToken('');
    setData(null);
    setError('');
  };

  return (
    <main className="admin olive">
      <div className="wrap">
        <a href="#top">← Back to site</a>
        <h2>Admin</h2>
        {error && <p className="notice bad" role="alert">{error}</p>}
        {!data ? (
          <form className="toolbar" onSubmit={(e) => { e.preventDefault(); run(async () => {}); }}>
            <input type="password" placeholder="Admin password" aria-label="Admin password" value={token} onChange={(e) => setToken(e.target.value)} required />
            <button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
        ) : (
          <>
            <div className="toolbar">
              {['products', 'enquiries'].map((name) => (
                <button key={name} className={`tab ${tab === name ? 'active' : ''}`} aria-pressed={tab === name} onClick={() => { setTab(name); setError(''); }}>
                  {name === 'products' ? 'Products' : 'Enquiries'} ({data[name].length})
                </button>
              ))}
              <button className="tab" onClick={() => run(async () => {})}>Refresh</button>
              <button className="tab" onClick={logout}>Sign out</button>
            </div>
            {tab === 'products'
              ? <AdminProducts products={data.products} call={call} run={run} busy={busy} />
              : <AdminEnquiries enquiries={data.enquiries} products={data.products} call={call} run={run} busy={busy} />}
          </>
        )}
      </div>
    </main>
  );
}
