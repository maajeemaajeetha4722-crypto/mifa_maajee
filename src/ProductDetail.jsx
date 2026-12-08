import { useState } from 'react';
import EnquiryForm from './EnquiryForm.jsx';
import { rupees } from './format.js';

export default function ProductDetail({ id, products, status }) {
  const [selected, setSelected] = useState(id);
  const product = products.find((p) => String(p.id) === id);

  if (!product) {
    return (
      <section className="olive page">
        <div className="wrap">
          <p>{status === 'loading' ? 'Loading…' : status === 'error' ? 'This product could not be loaded.' : 'Product not found.'}</p>
          <a href="#/products">← All products</a>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="cream page">
        <div className="wrap">
          <a href="#/products">← All products</a>
          <h2 className="title">{product.name}</h2>
          <p className="lead">{product.description}</p>
          <p className="big-price">{rupees.format(product.price)} <small>/ {product.pack_size}</small></p>
          <p><strong>{product.in_stock ? 'In stock' : 'Out of stock'}</strong></p>
          {product.details && <p className="details">{product.details}</p>}
        </div>
      </section>
      <section className="olive">
        <div className="wrap narrow">
          <h2>Enquire about this product</h2>
          <EnquiryForm products={products} selected={selected} onSelect={setSelected} />
        </div>
      </section>
    </>
  );
}
