import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Auth from '../buyer/Auth';
import { passwordRecord, registerBuyer } from '../buyer/model';
import { useStore } from '../buyer/Store';
import { Field, Notice } from '../buyer/UI';
import { applicant, applyForShop } from './market';

const demoShops = ['peak-audio-pk', 'homecrafts'];
const demoPassword = 'ShopDemo2026';

export function SellerLogin() {
  const { db, update } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function prepareDemo(slug) {
    setBusy(true);
    const email = slug + '@example.test';
    try {
      const credential = await passwordRecord(demoPassword);
      update((draft) => {
        const user = draft.users.find((u) => u.email === email);
        const existing = draft.market.applications.find((row) => row.slug === slug);
        if (existing && existing.owner === user?.id) return;
        if (user || existing) throw Error('This demo identity is already in use.');
        const shop = draft.market.shops[slug];
        const account = registerBuyer(draft, shop.name, email, credential);
        account.verified = true;
        draft.market.applications.push({
          owner: account.id,
          slug,
          status: 'Approved',
          name: shop.name,
          shopName: shop.name,
          city: shop.city,
          reason: '',
        });
      });
      navigate('/seller/login?email=' + encodeURIComponent(email), { replace: true });
      setNotice('The email is filled in above. Demo password: ' + demoPassword);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Auth key={location.search} mode="login" sellerLogin />
      <section className="auth-panel panel">
        <h2>Try a demo shop</h2>
        <p>Choose a shop to prepare its local demo sign-in.</p>
        <div className="buyer-links">
          {demoShops.map((slug) => (
            <button disabled={busy} key={slug} onClick={() => prepareDemo(slug)}>
              {db.market.shops[slug].name}
            </button>
          ))}
        </div>
        <Notice>{notice}</Notice>
        <Link to="/seller/apply">Apply for your own shop →</Link>
      </section>
    </>
  );
}

export function Application() {
  const { buyer, db, update } = useStore();
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const previous = applicant(db);
  if (!buyer)
    return (
      <section className="auth-panel">
        <h1>Apply for a shop</h1>
        <p>Use a verified buyer account to apply.</p>
        <div className="buyer-links">
          <Link className="button" to="/register?next=apply">
            Create account
          </Link>
          <Link to="/login?next=apply">Sign in</Link>
        </div>
      </section>
    );
  if (previous && previous.status !== 'Rejected') return <Navigate replace to="/seller/status" />;
  if (!buyer.verified)
    return (
      <section className="auth-panel">
        <h1>Verify your email to apply</h1>
        <Link to={'/verify-email?next=apply&email=' + encodeURIComponent(buyer.email)}>
          Verify email
        </Link>
      </section>
    );
  function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      update((draft) => applyForShop(draft, data));
      navigate('/seller/status');
    } catch (e) {
      setNotice(e.message);
    }
  }
  return (
    <section className="application">
      <h1>Seller application</h1>
      <p>Applying as {buyer.email}</p>
      <form onSubmit={submit} className="buyer-form">
        <fieldset className="panel buyer-form">
          <legend>Private applicant details</legend>
          <Field title="Full name" name="name" defaultValue={previous?.name || buyer.name} />
          <Field title="Phone" type="tel" name="phone" defaultValue={previous?.phone} />
          <Field title="Dispatch address" name="dispatch" defaultValue={previous?.dispatch} />
          <Field
            title="Demo ID number"
            name="demoId"
            placeholder="12345-1234567-1"
            pattern="([0-9]{13}|[0-9]{5}-[0-9]{7}-[0-9])"
          />
          <small>Use a fictional 13-digit number. Only the last four digits are saved.</small>
        </fieldset>
        <fieldset className="panel buyer-form">
          <legend>Public shop details</legend>
          {Object.entries({
            shopName: 'Shop name',
            slug: 'Shop URL slug',
            category: 'Category',
            description: 'Description',
            city: 'City',
            logo: 'Logo URL (optional)',
            banner: 'Banner URL (optional)',
          }).map(([key, label]) => (
            <Field
              key={key}
              title={label}
              name={key}
              defaultValue={previous?.[key]}
              type={['logo', 'banner'].includes(key) ? 'url' : 'text'}
              required={!['logo', 'banner'].includes(key)}
            />
          ))}
        </fieldset>
        <Notice>{notice}</Notice>
        <button className="button">
          {previous ? 'Resubmit application' : 'Submit application'}
        </button>
      </form>
    </section>
  );
}
export function ApplicationStatus() {
  const { db } = useStore();
  const row = applicant(db);
  if (!row) return <Navigate replace to="/seller/apply" />;
  return (
    <section className="auth-panel panel">
      <p className="eyebrow">{row.shopName}</p>
      <h1>Application status</h1>
      <h2>{row.status}</h2>
      {row.status === 'Pending' && <p>Your application is waiting for staff review.</p>}
      {row.reason && <p>{row.reason}</p>}
      {row.lastFour && <p>Demo ID ending in {row.lastFour}</p>}
      {row.status === 'Rejected' && <Link to="/seller/apply">Edit and resubmit →</Link>}
      {row.status === 'Approved' && (
        <Link className="button" to="/seller/dashboard">
          Open dashboard
        </Link>
      )}
      <div className="buyer-links">
        <Link to="/seller/login">Seller sign-in</Link>
        <Link to="/account">Buyer account</Link>
      </div>
    </section>
  );
}
