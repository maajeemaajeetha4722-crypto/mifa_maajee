import { useActionState, useState } from 'react';
import { request } from './api.js';

const EMPTY = { name: '', phone: '', quantity: '1', message: '' };

export default function EnquiryForm({ products, selected, onSelect }) {
  const [fields, setFields] = useState(EMPTY);

  const [result, submit, pending] = useActionState(async () => {
    try {
      await request('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, productId: selected }),
      });
      setFields(EMPTY);
      onSelect('');
      return { ok: true, text: 'Thank you. We have received your enquiry.' };
    } catch (err) {
      return { ok: false, text: err.message };
    }
  }, null);

  const bind = (key) => ({
    name: key,
    value: fields[key],
    onChange: (e) => setFields({ ...fields, [key]: e.target.value }),
  });

  return (
    <form action={submit} className="form">
      <label>Your name<input {...bind('name')} required minLength={2} maxLength={100} autoComplete="name" /></label>
      <label>Phone<input {...bind('phone')} type="tel" required pattern="[0-9+\- ]{7,20}" autoComplete="tel" /></label>
      <label>Product
        <select value={selected} onChange={(e) => onSelect(e.target.value)} required>
          <option value="">Choose a product</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label>Quantity (litres)<input {...bind('quantity')} type="number" min="1" max="100000" required /></label>
      <label className="full">Message (optional)<textarea {...bind('message')} rows="3" maxLength={1000} /></label>
      <button className="button full" disabled={pending}>{pending ? 'Sending…' : 'Send enquiry'}</button>
      {result && <p className={`full notice ${result.ok ? 'ok' : 'bad'}`} role="status">{result.text}</p>}
    </form>
  );
}
