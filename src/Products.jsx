import { rupees } from './format.js';

export default function Products({ products, status }) {
  if (status === 'loading') return <p>Loading products…</p>;
  if (status === 'error') return <p role="alert">Products could not be loaded. Please try again later.</p>;
  if (products.length === 0) return <p>No products to show.</p>;

  return (
    <ul className="grid">
      {products.map((p) => (
        <li className="card" key={p.id}>
          <h3><a href={`#/products/${p.id}`}>{p.name}</a></h3>
          <p>{p.description}</p>
          <p className="price">{rupees.format(p.price)} <small>/ {p.pack_size}</small></p>
          {!p.in_stock && <p><strong>Out of stock</strong></p>}
          <a className="button" href={`#/products/${p.id}`}>View details</a>
        </li>
      ))}
    </ul>
  );
}
