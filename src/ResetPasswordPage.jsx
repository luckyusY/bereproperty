import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Wrench } from 'lucide-react';
import { api } from './api.js';
import { PasswordInput } from './AuthPage.jsx';
import { LoadFailed, Loading } from './components.jsx';
import { useAuth } from './contexts.jsx';
import { supportPhone, whatsappUrl } from './data.js';

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  // The code sits after the # so it is never sent in a page address or saved in server logs.
  const token = useLocation().hash.slice(1);
  const [link, setLink] = useState({ state: 'checking' });
  const [attempt, setAttempt] = useState(0);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLink({ state: 'checking' });
    api('/auth/reset-password/check', { method: 'POST', body: JSON.stringify({ token }) })
      .then(({ email }) => active && setLink({ state: 'ready', email }))
      .catch(failure => active && setLink({ state: failure.status === 400 ? 'expired' : 'failed' }));
    return () => { active = false; };
  }, [token, attempt]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const { user } = await resetPassword(token, password);
      navigate(user.role === 'seller' ? '/seller' : '/account', { replace: true });
    } catch (failure) {
      if (failure.status === 410) setLink({ state: 'expired' });
      else setError(failure.message);
      setBusy(false);
    }
  }

  if (link.state === 'checking') return <Loading label="Checking your link"/>;
  if (link.state === 'failed') return <LoadFailed onRetry={() => setAttempt(count => count + 1)}/>;
  const expired = link.state === 'expired';
  return <div className="auth-wrap">
    <div className="auth-aside"><h1>{expired ? 'Let’s get you back in.' : 'Almost there.'}</h1><p>{expired ? 'Reset links work once and stop after 24 hours.' : 'Choose a new password and you are signed in.'}</p><div className="auth-aside-stamp"><Wrench size={22}/><span>Build what’s<br/>next.</span></div></div>
    <section className="auth-card">
      {expired ? <>
        <h2>This link no longer works</h2>
        <p className="auth-subtitle">It was already used, replaced by a newer one, or is too old. Ask us for a new link.</p>
        <a className="button-whatsapp" href={whatsappUrl(supportPhone, 'Hello BereProperty, my password reset link no longer works. Please send me a new one. My account email is: ')} target="_blank" rel="noopener noreferrer">Ask for a new link</a>
        <p className="auth-switch">Remember your password? <Link to="/sign-in">Sign in</Link></p>
      </> : <>
        <h2>Choose a new password</h2>
        <p className="auth-subtitle">For {link.email}. Other devices will be signed out.</p>
        <form onSubmit={submit} className="auth-form">
          <input type="email" autoComplete="username" value={link.email} readOnly hidden/>
          <PasswordInput label="New password" isNew value={password} onChange={event => setPassword(event.target.value)}/>
          {error && <div role="alert" className="form-error">{error}</div>}
          <button disabled={busy} className="button-amber auth-submit">{busy ? 'One moment…' : 'Save and sign in'} <ArrowRight size={15}/></button>
        </form>
      </>}
    </section>
  </div>;
}
