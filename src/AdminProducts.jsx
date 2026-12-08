import { useState } from 'react';
import { rupees } from './format.js';

const EMPTY = { name: '', description: '', details: '', packSize: '1 litre', price: '', inStock: true };

export default function AdminProducts({ products, call, run, busy }) {
  const [form, setForm] = useState(null); // null = form closed

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const edit = (p) => setForm({
    id: p.id, name: p.name, description: p.description, details: p.details,
    packSize: p.pack_size, price: p.price, inStock: p.in_stock,
  });

  const save = async (e) => {
    e.preventDefault();
    const ok = await run(() => call(form.id ? `/api/products/${form.id}` : '/api/products', form.id ? 'PUT' : 'POST', form));
    if (ok) setForm(null);
  };

  const remove = (p) => {
    if (!window.confirm(`Delete "${p.name}"? Its enquiries are kept.`)) return;
    run(() => call(`/api/products/${p.id}`, 'DELETE'));
    if (form?.id === p.id) setForm(null);
  };

  return (
    <>
      {!form && <button className="button" onClick={() => setForm(EMPTY)}>+ Add product</button>}
      {form && (
        <form className="form panel" onSubmit={save} key={form.id ?? 'new'}>
          <h3 className="full">{form.id ? 'Edit product' : 'New product'}</h3>
          <label>Name<input {...bind('name')} required minLength={2} maxLength={100} autoFocus /></label>
          <label>Pack size<input {...bind('packSize')} required maxLength={50} /></label>
          <label>Price (₹)<input {...bind('price')} type="number" min="0" step="0.01" required /></label>
          <label className="check"><input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> In stock</label>
          <label className="full">Short description (listing page)<input {...bind('description')} required maxLength={300} /></label>
          <label className="full">Full description (product page)<textarea {...bind('details')} rows="5" maxLength={3000} /></label>
          <div className="full actions">
            <button className="button" disabled={busy}>Save</button>
            <button type="button" className="small" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="table">
        <table>
          <thead><tr><th>Name</th><th>Pack</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.pack_size}</td><td>{rupees.format(p.price)}</td><td>{p.in_stock ? 'Yes' : 'No'}</td>
                <td className="actions">
                  <button className="small" onClick={() => edit(p)}>Edit</button>
                  <button className="small danger" disabled={busy} onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
