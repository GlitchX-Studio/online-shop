import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { consumeMessage, issueMessage, normalizeEmail, passwordRecord, registerBuyer, signIn } from './model';
import { useStore } from './Store';
import { DemoMessage, Field, Notice } from './UI';

const titles = { register:'Create a buyer account', login:'Buyer sign-in', verify:'Verify your email', forgot:'Forgot password', reset:'Reset password' };

export default function Auth({mode, sellerLogin = false}) {
  const { db, update } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = sellerLogin ? 'seller' : params.get('next');
  const destination = new Map([['checkout','/checkout'],['seller','/seller/dashboard'],['apply','/seller/apply']]).get(next) || '/account';
  const query = new URLSearchParams({next:next || 'account'});
  const [email, setEmail] = useState(params.get('email') || '');
  const [challenge, setChallenge] = useState(false);
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.message || '');
  const [busy, setBusy] = useState(false);
  const address = normalizeEmail(email);
  const user = db.users.find(row => row.email === address);
  const purpose = mode === 'verify' ? 'verify' : mode === 'reset' ? 'reset' : 'login';
  const linkToken = (mode === 'verify' || mode === 'reset') && params.get('token');
  const needsCode = challenge || mode === 'verify' || mode === 'reset';
  const message = db.messages.find(row => row.user === user?.id && row.purpose === purpose);
  function path(page) {
    const search = new URLSearchParams(query);
    search.set('email',address);
    return '/' + page + '?' + search;
  }
  function resend() {
    update(draft => {
      const account = draft.users.find(row => row.email === address);
      if (account && (purpose !== 'verify' || !account.verified)) issueMessage(draft,account,purpose);
    });
    if (linkToken) navigate(path(mode === 'verify' ? 'verify-email' : 'reset-password'),{replace:true});
    setNotice('If the account is eligible, a fresh code is in the demo inbox.');
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') || '');
    setBusy(true); setNotice('');
    try {
      if (mode === 'register') {
        const name = String(data.get('name')).trim();
        if (!name) throw Error('Enter your name.');
        const credential = await passwordRecord(password);
        update(draft => issueMessage(draft,registerBuyer(draft,name,address,credential),'verify'));
        navigate(path('verify-email'));
      } else if (mode === 'forgot') {
        update(draft => {
          const account = draft.users.find(row => row.email === address);
          if (account) issueMessage(draft,account,'reset');
        });
        navigate(path('reset-password'));
      } else if (mode === 'login' && !challenge) {
        const record = user && await passwordRecord(password,user.credential.salt);
        if (!user || record.digest !== user.credential.digest) throw Error('Check your email and demo password.');
        const remembered = update(draft => {
          const account = draft.users.find(row => row.id === user.id);
          if (account.credential.digest !== record.digest) throw Error('Your password changed. Try signing in again.');
          if (account.remembered) signIn(draft,account);
          else issueMessage(draft,account,'login');
          return account.remembered;
        });
        if (remembered) navigate(destination); else setChallenge(true);
      } else {
        const credential = mode === 'reset' ? await passwordRecord(password) : null;
        const ok = update(draft => {
          const account = draft.users.find(row => row.email === address);
          if (!account || !consumeMessage(draft,account,purpose,linkToken || String(data.get('code')).trim())) return false;
          if (mode === 'verify') account.verified = true;
          if (mode === 'reset') {
            account.credential = credential; account.remembered = false;
            if (draft.current === account.id) draft.current = null;
            draft.messages = draft.messages.filter(row => row.user !== account.id);
          }
          if (mode === 'login') {
            account.remembered = true; account.lastLogin = Date.now();
            signIn(draft,account);
          }
          return true;
        });
        if (!ok) throw Error('Code invalid or expired. Try again or request a fresh code.');
        if (mode === 'login') navigate(destination);
        else if (mode === 'verify' && db.current === user?.id) navigate(destination);
        else navigate(path('login'), {state:{message:mode === 'verify' ? 'Email verified. Sign in to continue.' : 'Password reset. Sign in to continue.'}});
      }
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <section className="auth-panel"><Link to="/" className="crumb">← Marketplace</Link>
    <h1>{challenge ? 'Enter your login code'  : sellerLogin ? 'Seller sign-in' : titles[mode]}</h1>
    <p className="muted">Local marketplace demo · Use a fictional email and a demo password.</p>
    <form onSubmit={submit} className="buyer-form">
      {mode === 'register' && <Field title="Full name" name="name" autoComplete="name" maxLength={80}/>}
      <Field title="Email address" type="email" value={email} readOnly={challenge} onChange={e => setEmail(e.target.value)} autoComplete="email"/>
      {(mode === 'register' || mode === 'reset' || (mode === 'login' && !challenge)) &&
        <Field title={mode === 'reset' ? 'New demo password' : 'Demo password'} name="password" type="password" minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/>}
      {linkToken && <p>Demo email link opened for {address}.</p>}
      {needsCode && !linkToken && <><Field title="Six-digit code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code"/>
        <DemoMessage message={message} href={message && (mode === 'verify' || mode === 'reset') ? path(mode === 'verify' ? 'verify-email' : 'reset-password')+'&token='+encodeURIComponent(message.token) : undefined}/></>}
      <Notice>{notice}</Notice>
      <button className="button" disabled={busy}>{busy ? 'Please wait…' : challenge ? 'Confirm sign-in' : ({login:'Sign in',register:'Create account',verify:'Verify email',forgot:'Request reset code',reset:'Save new password'})[mode]}</button>
    </form>
    <div className="buyer-links">{needsCode && <button onClick={resend}>Request fresh code</button>}
      {mode === 'login' && <><Link to={path('register')}>Create an account</Link><Link to={path('forgot-password')}>Forgot password?</Link></>}
      {mode !== 'login' && <Link to={path('login')}>Back to sign-in</Link>}</div>
  </section>;
}
