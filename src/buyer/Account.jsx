import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { normalizeEmail, passwordRecord, issueMessage, requireBuyer, consumeMessage } from './model';
import { useStore } from './Store';
import { AccountFrame, Field, Notice, DemoMessage, addressText } from './UI';

export function Settings() {
  const { buyer, db, update } = useStore();
  const [notice,setNotice] = useState('');
  const navigate = useNavigate();
  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const email = normalizeEmail(String(data.get('email')));
    try {
      if (!name) throw Error('Enter your name.');
      if ((await passwordRecord(String(data.get('password')),buyer.credential.salt)).digest !== buyer.credential.digest)
        throw Error('Check your current password.');
      update(draft => {
        const account = requireBuyer(draft);
        if (draft.users.some(row => row.id !== account.id && row.email === email)) throw Error('Email already in use.');
        account.name = name;
        if (email !== account.email) { account.pendingEmail = email; issueMessage(draft,account,'change'); }
      });
      setNotice(email === buyer.email ? 'Profile saved.' : 'Confirm the code to switch your email.');
    } catch(error) { setNotice(error.message); }
  }
  function confirm(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code');
    const result = update(draft => {
      const account = requireBuyer(draft);
      if (!account.pendingEmail || draft.users.some(row => row.email === account.pendingEmail)) return false;
      if (!consumeMessage(draft,account,'change',code)) return false;
      account.email = account.pendingEmail; account.pendingEmail = ''; account.verified = true;
      return true;
    });
    setNotice(result ? 'Email updated.' : 'Check the code and email address.');
  }
  return <AccountFrame title="Account settings"><div className="buyer-columns">
    <section className="panel"><h2>Profile</h2><form key={buyer.email} className="buyer-form" onSubmit={save}>
      <Field title="Full name" name="name" defaultValue={buyer.name}/><Field title="Email address" name="email" type="email" defaultValue={buyer.email}/>
      <Field title="Current demo password" type="password" name="password" autoComplete="current-password"/><button className="button">Save changes</button></form>
      {buyer.pendingEmail && <form className="buyer-form" onSubmit={confirm}><p>Confirm {buyer.pendingEmail}</p><Field title="Confirmation code" name="code" pattern="[0-9]{6}"/>
        <DemoMessage message={db.messages.find(row => row.user === buyer.id && row.purpose === 'change')}/><button>Confirm email</button></form>}
      <Notice>{notice}</Notice></section>
    <section className="panel"><h2>Sign-in and devices</h2><p>{buyer.verified ? 'Email verified' : 'Email verification pending'}</p>
      {!buyer.verified && <Link to={'/verify-email?email='+encodeURIComponent(buyer.email)}>Verify email</Link>}
      <h3>This device</h3><p>Location unavailable · Local browser session</p>
      {buyer.lastLogin && <small>Last code sign-in · {new Date(buyer.lastLogin).toLocaleString()}</small>}
      <div className="buyer-links"><button onClick={() => {update(d => {requireBuyer(d).remembered = false;}); setNotice('A code will be required at your next sign-in.');}}>Forget this device</button>
      <button onClick={() => {update(d => {d.current = null;}); navigate('/login');}}>Sign out</button></div></section>
    </div></AccountFrame>;
}

export function Addresses() {
  const { buyer, update } = useStore();
  const [params] = useSearchParams();
  const [editing, setEditing] = useState(null);
  const [notice,setNotice] = useState('');
  const blank = {name:'',street:'',city:'',postal:''};
  function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = Object.fromEntries(Object.keys(blank).map(key => [key,String(data.get(key)).trim()]));
    if (Object.values(fields).some(value => !value)) { setNotice('Complete all address fields.'); return; }
    update(draft => {
      const account = requireBuyer(draft);
      const address = account.addresses.find(row => row.id === editing?.id);
      if (address) Object.assign(address,fields);
      else account.addresses.push({...fields,id:crypto.randomUUID(),primary:account.addresses.length === 0});
    });
    setEditing(null); setNotice('Address saved.');
  }
  return <AccountFrame title="Saved addresses"><div className="buyer-links"><button className="button" onClick={() => setEditing(blank)}>Add address</button>
    {params.get('next') === 'checkout' && <Link to="/checkout">Return to checkout →</Link>}</div>
    {editing && <form className="panel buyer-form" key={editing.id || 'new'} onSubmit={save}><h2>{editing.id ? 'Edit address' : 'New address'}</h2>
      {Object.entries({name:'Recipient name',street:'Street and house number',city:'City',postal:'Postal code'}).map(([key,title]) =>
        <Field key={key} name={key} title={title} defaultValue={editing[key]} maxLength={160}/>)}
      <div className="buyer-links"><button className="button">Save address</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div></form>}
    <Notice>{notice}</Notice>{!buyer.addresses.length && <p>No saved addresses yet.</p>}
    <div className="address-grid">{buyer.addresses.map(row => <article className="panel" key={row.id}><h3>{row.name}</h3><p>{addressText(row)}</p>
      {row.primary && <small>Default delivery address</small>}<div className="buyer-links"><button onClick={() => setEditing(row)}>Edit</button>
        {!row.primary && <button onClick={() => update(d => requireBuyer(d).addresses.forEach(a => {a.primary = a.id === row.id;}))}>Make default</button>}
        <button onClick={() => {update(d => {const a=requireBuyer(d); a.addresses=a.addresses.filter(x=>x.id!==row.id); if(row.primary && a.addresses.length) a.addresses[0].primary=true;}); if(editing?.id===row.id)setEditing(null);}}>Delete</button>
      </div></article>)}</div></AccountFrame>;
}
