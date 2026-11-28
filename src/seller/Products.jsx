import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../buyer/Store';
import { Field, Notice } from '../buyer/UI';
import { formatPrice } from '../catalog';
import { deleteDraft, ownListings, saveListing } from './market';

export function ProductList() {
  const { db, update } = useStore();
  const [filter, setFilter] = useState('All');
  const [notice, setNotice] = useState('');
  const visible = ownListings(db).filter((p) => filter === 'All' || p.state === filter);
  return (
    <>
      <div className="section-heading">
        <h1>Products</h1>
        <Link className="button" to="/seller/products/new">
          Add product
        </Link>
      </div>
      <label className="seller-filter">
        Listing status
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {['All', 'Draft', 'Published', 'Archived'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <Notice>{notice}</Notice>
      <div className="panel-stack">
        {visible.map((item) => (
          <article className="panel seller-row" key={item.id}>
            <img src={item.photo} alt="" />
            <div>
              <h3>
                <Link to={'/seller/products/' + item.id}>{item.name}</Link>
              </h3>
              <p>
                {item.state} · {formatPrice(item.price)} · {item.stock} standard units
              </p>
            </div>
            <div className="buyer-links">
              <Link to={'/seller/products/' + item.id}>Edit</Link>
              {item.state === 'Draft' && !item.everPublished && (
                <button
                  onClick={() => {
                    try {
                      update((d) => deleteDraft(d, item.id));
                      setNotice('Draft deleted.');
                    } catch (e) {
                      setNotice(e.message);
                    }
                  }}
                >
                  Delete draft
                </button>
              )}
            </div>
          </article>
        ))}
        {!visible.length && <p>No listings match this status.</p>}
      </div>
    </>
  );
}
function editorFields(item) {
  if (!item)
    return {
      name: '',
      category: '',
      description: '',
      price: '',
      stock: '0',
      images: '',
      state: 'Draft',
      variants: [],
    };
  return {
    ...item,
    price: item.price / 100,
    images: item.images.join('\n'),
    variants: item.variants.map((v) => ({ ...v, price: v.price / 100 })),
  };
}
export function ProductEditor() {
  const { db, update } = useStore();
  const { id } = useParams();
  const item = ownListings(db).find((p) => p.id === id);
  const navigate = useNavigate();
  const [fields, setFields] = useState(() => editorFields(item));
  const [notice, setNotice] = useState('');
  if (id && !item)
    return (
      <>
        <h1>Listing unavailable</h1>
        <Link to="/seller/products">Your products</Link>
      </>
    );
  function change(key, value) {
    setFields((current) => ({ ...current, [key]: value }));
  }
  function editVariant(index, key, value) {
    change(
      'variants',
      fields.variants.map((v, i) => (i === index ? { ...v, [key]: value } : v))
    );
  }
  function save(event) {
    event.preventDefault();
    try {
      update((d) => saveListing(d, id, fields));
      navigate('/seller/products');
    } catch (e) {
      setNotice(e.message);
    }
  }
  return (
    <>
      <h1>{item ? 'Edit product' : 'New product'}</h1>
      <form className="panel buyer-form application" onSubmit={save}>
        {Object.entries({
          name: 'Product name',
          category: 'Category',
          description: 'Description',
        }).map(([key, label]) => (
          <Field
            key={key}
            title={label}
            value={fields[key]}
            onChange={(e) => change(key, e.target.value)}
          />
        ))}
        <label>
          Product image URLs · one per line
          <textarea
            required
            rows={3}
            value={fields.images}
            onChange={(e) => change('images', e.target.value)}
          />
        </label>
        <div className="address-grid">
          <Field
            title="Standard price (PKR)"
            type="number"
            min=".01"
            step=".01"
            value={fields.price}
            onChange={(e) => change('price', e.target.value)}
          />
          <Field
            title="Standard stock"
            type="number"
            min="0"
            step="1"
            value={fields.stock}
            onChange={(e) => change('stock', e.target.value)}
          />
        </div>
        <fieldset>
          <legend>Additional variants</legend>
          {fields.variants.map((v, i) => (
            <div className="variant-row" key={v.id || v.key}>
              <Field
                title="Variant name"
                value={v.label}
                onChange={(e) => editVariant(i, 'label', e.target.value)}
              />
              <Field
                title="Price (PKR)"
                type="number"
                min=".01"
                step=".01"
                value={v.price}
                onChange={(e) => editVariant(i, 'price', e.target.value)}
              />
              <Field
                title="Stock"
                type="number"
                min="0"
                step="1"
                value={v.stock}
                onChange={(e) => editVariant(i, 'stock', e.target.value)}
              />
              <button
                type="button"
                onClick={() =>
                  change(
                    'variants',
                    fields.variants.filter((_, index) => i !== index)
                  )
                }
              >
                Remove variant
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              change('variants', [
                ...fields.variants,
                { key: crypto.randomUUID(), label: '', price: fields.price, stock: 0 },
              ])
            }
          >
            Add variant
          </button>
        </fieldset>
        <label>
          Listing status
          <select value={fields.state} onChange={(e) => change('state', e.target.value)}>
            {['Draft', 'Published', 'Archived'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <Notice>{notice}</Notice>
        <div className="buyer-links">
          <button className="button">Save product</button>
          <Link to="/seller/products">Cancel</Link>
        </div>
      </form>
    </>
  );
}
