import { useEffect, useState, useSyncExternalStore } from 'react';
import { request } from './api.js';
import Products from './Products.jsx';
import ProductList from './ProductList.jsx';
import ProductDetail from './ProductDetail.jsx';
import EnquiryForm from './EnquiryForm.jsx';
import Admin from './Admin.jsx';

// Edit your business details here.
const COMPANY = {
  name: 'Olive Ridge Oils',
  phone: '+91 00000 00000',
  email: 'sales@example.com',
  address: 'Your mill address, City, PIN',
};

const subscribe = (cb) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [selected, setSelected] = useState('');
  const isAdmin = hash === '#admin' || hash === '#/admin';
  const productId = hash.match(/^#\/products\/(\d+)$/)?.[1];

  // Reload after leaving the admin area, so edits show on the site.
  useEffect(() => {
    if (isAdmin) return;
    request('/api/products')
      .then((rows) => { setProducts(rows); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, [isAdmin]);

  // Pages (#/...) start at the top; section links (#about) scroll to the section.
  useEffect(() => {
    const section = !hash.startsWith('#/') && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash]);

  if (isAdmin) return <Admin />;

  let page;
  if (productId) {
    page = <ProductDetail key={productId} id={productId} products={products} status={status} />;
  } else if (hash === '#/products') {
    page = <ProductList products={products} status={status} />;
  } else {
    page = (
      <>
        <section className="hero olive">
          <div className="wrap">
            <h1>Pure oils, pressed in small batches.</h1>
            <p>Groundnut, sesame, coconut and mustard oil for homes, shops and caterers.</p>
            <a className="button" href="#enquiry">Request a quote</a>
          </div>
        </section>

        <section id="products" className="magenta">
          <div className="wrap">
            <h2>Our products</h2>
            <Products products={products} status={status} />
            <p className="more"><a className="button" href="#/products">View all products</a></p>
          </div>
        </section>

        <section id="about" className="cream">
          <div className="wrap about">
            <h2>From seed to bottle</h2>
            <ol>
              <li><h3>Sourcing</h3><p>Seeds and copra are bought from growers and checked before pressing.</p></li>
              <li><h3>Pressing</h3><p>Small batches are pressed slowly to keep flavour and aroma.</p></li>
              <li><h3>Settling and packing</h3><p>Oil settles naturally, is filtered and then sealed.</p></li>
            </ol>
          </div>
        </section>

        <section id="enquiry" className="olive">
          <div className="wrap narrow">
            <h2>Order or ask for a quote</h2>
            <p>Send your requirement and we will call you back.</p>
            <EnquiryForm products={products} selected={selected} onSelect={setSelected} />
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <header className="nav">
        <a className="brand" href="#top">{COMPANY.name}</a>
        <nav>
          <a href="#/products">Products</a>
          <a href="#about">About</a>
          <a href="#enquiry">Order</a>
        </nav>
      </header>

      <main id="top">{page}</main>

      <footer className="magenta">
        <div className="wrap">
          <strong>{COMPANY.name}</strong>
          <p>{COMPANY.address}<br />{COMPANY.phone} · {COMPANY.email}</p>
        </div>
      </footer>
    </>
  );
}
