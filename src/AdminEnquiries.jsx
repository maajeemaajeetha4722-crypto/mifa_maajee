import { useState } from 'react';

const STATUSES = ['new', 'contacted', 'closed'];
const EMPTY = { name: '', phone: '', productId: '', quantity: 1, message: '', status: 'new' };

export default function AdminEnquiries({ enquiries, products, call, run, busy }) {
  const [form, setForm] = useState(null);
  const [filter, setFilter] = useState('all');
  const shown = enquiries.filter((e) => filter === 'all' || e.status === filter);

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const edit = (r) => setForm({
    id: r.id, name: r.name, phone: r.phone, productId: r.product_id ?? '',
    quantity: r.quantity, message: r.message, status: r.status,
  });

  const save = async (e) => {
    e.preventDefault();
    const ok = await run(() => call(form.id ? `/api/enquiries/${form.id}` : '/api/enquiries', form.id ? 'PUT' : 'POST', form));
    if (ok) setForm(null);
  };

  const remove = (r) => {
    if (!window.confirm(`Delete the enquiry from ${r.name}?`)) return;
    run(() => call(`/api/enquiries/${r.id}`, 'DELETE'));
    if (form?.id === r.id) setForm(null);
  };

  return (
    <>
      <div className="toolbar">
        {!form && <button className="button" onClick={() => setForm(EMPTY)}>+ Add enquiry</button>}
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {form && (
        <form className="form panel" onSubmit={save} key={form.id ?? 'new'}>
          <h3 className="full">{form.id ? 'Edit enquiry' : 'New enquiry (phone or walk-in)'}</h3>
          <label>Name<input {...bind('name')} required minLength={2} maxLength={100} autoFocus /></label>
          <label>Phone<input {...bind('phone')} type="tel" required pattern="[0-9+\- ]{7,20}" /></label>
          <label>Product
            <select {...bind('productId')} required={!form.id}>
              <option value="">{form.id ? 'None (deleted)' : 'Choose a product'}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>Quantity (litres)<input {...bind('quantity')} type="number" min="1" max="100000" required /></label>
          {form.id && (
            <label>Status
              <select {...bind('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
          )}
          <label className="full">Message<textarea {...bind('message')} rows="3" maxLength={1000} /></label>
          <div className="full actions">
            <button className="button" disabled={busy}>Save</button>
            <button type="button" className="small" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
      {shown.length === 0 ? <p>No enquiries to show.</p> : (
        <div className="table">
          <table>
            <thead><tr><th>Date</th><th>Name</th><th>Phone</th><th>Product</th><th>Litres</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                  <td>{r.name}</td><td>{r.phone}</td><td>{r.product ?? '(deleted)'}</td><td>{r.quantity}</td><td>{r.message}</td><td>{r.status}</td>
                  <td className="actions">
                    <button className="small" onClick={() => edit(r)}>Edit</button>
                    <button className="small danger" disabled={busy} onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
