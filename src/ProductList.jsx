import { useState } from 'react';
import Products from './Products.jsx';

const SORTS = {
  default: () => 0,
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

export default function ProductList({ products, status }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const term = query.trim().toLowerCase();
  const shown = products
    .filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(term))
    .toSorted(SORTS[sort]);

  return (
    <section className="magenta page">
      <div className="wrap">
        <h2>All products</h2>
        <div className="toolbar">
          <input type="search" placeholder="Search products" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Default order</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>
        <Products products={shown} status={status} />
      </div>
    </section>
  );
}
