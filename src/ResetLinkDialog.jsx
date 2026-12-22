import React, { useEffect, useRef, useState } from 'react';
import { Copy, MessageCircle, X } from 'lucide-react';
import { api } from './api.js';
import { whatsappUrl } from './data.js';

// Lets an administrator hand someone a one-time link to choose a new password. The administrator never sees the password.
export default function ResetLinkDialog({ user, onClose }) {
  const dialog = useRef(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => { const element = dialog.current; element.showModal(); return () => element.close(); }, []);

  async function create() {
    setBusy(true); setError('');
    try { setResult(await api(`/admin/users/${user._id}/reset-link`, { method: 'POST' })); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  const link = result && `${window.location.origin}/reset-password#${result.token}`;
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); }
    catch { setError('Could not copy. Press and hold the link to copy it.'); }
  }

  return <dialog ref={dialog} className="reset-dialog" aria-labelledby="reset-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className="reset-close" aria-label="Close" onClick={onClose}><X size={19}/></button>
    <h2 id="reset-title">Reset password for {user.name}</h2>
    <p>{user.email}</p>
    {!result ? <>
      <p>This makes a link where they choose a new password. It works once, for 24 hours, and replaces any earlier link.</p>
      <p><b>First, make sure the request really came from the account owner.</b> Anyone with the link can open the account.</p>
      <button type="button" className="button-amber" disabled={busy} onClick={create}>{busy ? 'One moment…' : 'Create reset link'}</button>
    </> : <>
      {result.phone ? <>
        <p>Send it to the number on the account: <b>{result.phone}</b></p>
        <a className="button-whatsapp" href={whatsappUrl(result.phone, `Hello ${user.name}, use this link to choose a new BereProperty password. It works once, for 24 hours. Do not share it.\n\n${link}`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Send on WhatsApp</a>
      </> : <p>This account has no phone number. Check that you are talking to the owner, for example by asking about a past order, before you send the link.</p>}
      <label>Reset link<input readOnly value={link} onFocus={event => event.target.select()}/></label>
      <button type="button" className="button-outline" onClick={copy}><Copy size={16}/> {copied ? 'Copied' : 'Copy link'}</button>
    </>}
    {error && <div role="alert" className="form-error">{error}</div>}
  </dialog>;
}
