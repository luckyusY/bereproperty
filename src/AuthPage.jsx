import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShoppingBag, Store, Wrench } from 'lucide-react';
import { PlaceFields } from './components.jsx';
import { useAuth } from './contexts.jsx';
import { isPhone, supportPhone, whatsappUrl } from './data.js';

export default function AuthPage({ register = false }) {
  const { login, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [role, setRole] = useState(search.get('role') === 'seller' ? 'seller' : 'buyer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ province: 'Kigali City', district: '', businessCategory: 'Retailer' });
  const next = search.get('next');
  const selling = register && role === 'seller';
  const ordering = next === '/checkout';
  const set = key => event => setForm(state => ({ ...state, [key]: event.target.value }));
  const field = key => ({ value: form[key] || '', onChange: set(key) });

  async function submit(event) {
    event.preventDefault();
    if (register && form.phone && !isPhone(form.phone)) return setError('Enter a full phone number, for example 078X XXX XXX.');
    setBusy(true); setError('');
    try {
      const result = register ? await signUp({ name: form.name, email: form.email, password: form.password, phone: form.phone, role, ...(selling ? { store: { name: form.storeName, province: form.province, district: form.district, category: form.businessCategory, description: form.description } } : {}) }) : await login(form.email, form.password);
      const home = { admin: '/admin', seller: '/seller' }[result.user.role] || '/account';
      navigate(result.user.role === 'seller' && ordering ? '/cart' : next || home, { replace: true });
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  return <div className="auth-wrap">
    <div className="auth-aside"><h1>{selling ? 'Sell to buyers across Rwanda.' : register ? 'Order from shops across Rwanda.' : 'Welcome back.'}</h1><p>{selling ? 'Open your shop, add products with photos, and get orders on your phone.' : 'Keep your orders and shop replies in one place.'}</p><div className="auth-aside-stamp"><Wrench size={22}/><span>Build what’s<br/>next.</span></div></div>
    <section className="auth-card">
      <Link to={ordering ? '/cart' : '/'} className="auth-back"><ArrowLeft size={14}/> {ordering ? 'Back to basket' : 'Back to marketplace'}</Link>
      <h2>{register ? selling ? 'Open your shop' : 'Create your account' : 'Sign in'}</h2>
      <p className="auth-subtitle">{ordering ? <>An account lets you follow this order. In a hurry? <Link to="/cart">Order on WhatsApp instead</Link>, no account needed.</> : register ? 'Choose how you want to use BereProperty.' : 'See your orders or manage your shop.'}</p>
      {register && !ordering && <div className="role-switch" role="group" aria-label="Account type"><button type="button" aria-pressed={role === 'buyer'} className={role === 'buyer' ? 'selected' : ''} onClick={() => setRole('buyer')}><ShoppingBag size={15}/> I want to buy</button><button type="button" aria-pressed={role === 'seller'} className={role === 'seller' ? 'selected' : ''} onClick={() => setRole('seller')}><Store size={15}/> I want to sell</button></div>}
      <form onSubmit={submit} className="auth-form">
        {selling && <>
          <label>Shop name<input required maxLength="120" {...field('storeName')}/></label>
          <PlaceFields value={form} onChange={place => setForm(state => ({ ...state, ...place }))}/>
          <label>What do you sell? (optional)<textarea maxLength="2000" {...field('description')} placeholder="e.g. Beds, wardrobes and office tables"/></label>
        </>}
        {register && <label>Your name<input required autoComplete="name" {...field('name')}/></label>}
        {register && <label>{selling ? 'Phone and WhatsApp number' : 'Phone number (optional)'}<input required={selling} type="tel" inputMode="tel" autoComplete="tel" {...field('phone')} placeholder="078X XXX XXX"/>{selling && <small>Buyers use this number to order from you.</small>}</label>}
        <label>Email address<input required type="email" autoComplete="email" {...field('email')} placeholder="you@example.com"/></label>
        <label>Password<span className="password-field"><input required type={showPassword ? 'text' : 'password'} minLength={register ? 10 : undefined} autoComplete={register ? 'new-password' : 'current-password'} {...field('password')}/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(shown => !shown)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>{register && <small>At least 10 characters.</small>}</label>
        {error && <div role="alert" className="form-error">{error}</div>}
        <button disabled={busy} className="button-amber auth-submit">{busy ? 'One moment…' : selling ? 'Open my shop' : register ? 'Create account' : 'Sign in'} <ArrowRight size={15}/></button>
      </form>
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to BereProperty?'} <Link to={`${register ? '/sign-in' : '/sign-up'}${next ? `?next=${encodeURIComponent(next)}` : ''}`}>{register ? 'Sign in' : 'Create account'}</Link></p>
      {!register && <p className="auth-footnote">Can’t sign in? <a href={whatsappUrl(supportPhone, 'Hello BereProperty, I can’t sign in to my account.')} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp</a></p>}
    </section>
  </div>;
}
