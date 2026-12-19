import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { api, auth } from './api.js';

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const list = (r) => r?.data?.data ?? r?.data ?? [];
const dt = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- small pieces ---------- */
function BarChart({ data, color = '#2563eb', fmt = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 52, h = 130;
  return (
    <svg viewBox={`0 0 ${data.length * w} ${h + 28}`} className="chart" role="img">
      {data.map((d, i) => {
        const bh = Math.max(2, (d.value / max) * h);
        return (
          <g key={d.label} transform={`translate(${i * w},0)`}>
            <rect x="8" y={h - bh} width={w - 16} height={bh} rx="5" fill={color}><title>{d.label}: {fmt(d.value)}</title></rect>
            <text x={w / 2} y={h + 18} textAnchor="middle" fontSize="10" fill="#64748b">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
const byDay = (items, valueOf, days = 7) => {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    out.push({ key: d.toDateString(), label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), value: 0 });
  }
  items.forEach((it) => { const s = out.find((o) => o.key === new Date(it.createdAt).toDateString()); if (s) s.value += valueOf(it); });
  return out;
};
const Msg = ({ m }) => (m?.text ? <div className={`msg ${m.kind}`}>{m.text}</div> : null);

/* ---------- landing ---------- */
function Landing({ go }) {
  const feats = [
    ['💳', 'Instant wallet', 'Every account gets a wallet with a unique ID. Top up with cards or UPI and spend instantly.'],
    ['⚡', 'Send in seconds', 'Transfer money to any FinPay wallet. Transfers are atomic: they fully succeed or fully roll back.'],
    ['🛡️', 'Fraud protection', 'Velocity checks and risk scoring flag suspicious transfers before money moves.'],
    ['🔐', 'OTP for big transfers', 'Large transfers need a one-time code, so a stolen session cannot drain your wallet.'],
    ['📊', 'Know where it goes', 'Live spending charts, searchable history and one-click CSV export.'],
    ['🔔', 'Real-time alerts', 'Get a notification for every credit, debit and security event on your account.'],
  ];
  return (
    <>
      <div className="nav"><div className="in">
        <div className="logo">Fin<span>Pay</span></div>
        <div className="links"><a href="#features">Features</a><a href="#how">How it works</a><a href="#security">Security</a><a href="/api/docs" target="_blank" rel="noreferrer">API docs</a></div>
        <button className="out sm" onClick={() => go('login')}>Sign in</button>
        <button className="sm" onClick={() => go('register')}>Get started</button>
      </div></div>
      <section className="hero"><div className="in">
        <div>
          <span className="badge">● Secure · Fast · Transparent</span>
          <h1>Your money, <em>moving at the speed of now.</em></h1>
          <p>FinPay is a modern digital wallet. Add money, send it to anyone in seconds and watch every rupee in a clean, real-time dashboard.</p>
          <div className="cta"><button onClick={() => go('register')}>Create free wallet</button><button className="out" onClick={() => go('login')}>Sign in</button></div>
        </div>
        <div className="mock">
          <small>Wallet balance</small><b>₹24,580.00</b>
          <div className="tx"><span>Sent to Priya</span><span>−₹1,200</span></div>
          <div className="tx"><span>Added via UPI</span><span>+₹5,000</span></div>
          <div className="tx"><span>Coffee Corner</span><span>−₹180</span></div>
        </div>
      </div></section>
      <section className="sec" id="features"><h2>Everything you need in one wallet</h2><p className="sub">Built like a real fintech product: secure by default, simple to use.</p>
        <div className="feat">{feats.map(([i, t, d]) => <div className="fc" key={t}><div className="ic">{i}</div><h3>{t}</h3><p>{d}</p></div>)}</div></section>
      <section className="sec" id="how" style={{ paddingTop: 0 }}><h2>Get going in three steps</h2><p className="sub">No paperwork, no waiting.</p>
        <div className="steps">
          <div className="step"><h3>Create your account</h3><p className="muted sm-t">Register with your email. Your wallet is created automatically.</p></div>
          <div className="step"><h3>Add money</h3><p className="muted sm-t">Top up securely through the payment gateway.</p></div>
          <div className="step"><h3>Send & track</h3><p className="muted sm-t">Pay anyone with their wallet ID and follow every transaction.</p></div>
        </div></section>
      <div className="band" id="security"><div className="stats">
        <div><b>JWT</b><span>Short-lived tokens + refresh rotation</span></div><div><b>ACID</b><span>Atomic database transactions</span></div>
        <div><b>OTP</b><span>Step-up auth on large transfers</span></div><div><b>Audit</b><span>Every action logged</span></div>
      </div></div>
      <section className="final"><h2>Ready to try FinPay?</h2><p>Create your wallet in under a minute.</p><button onClick={() => go('register')}>Get started free</button></section>
      <footer className="f">© {new Date().getFullYear()} FinPay · Built with React, Node.js, PostgreSQL & Redis · Demo project, uses a sandbox payment gateway</footer>
    </>
  );
}

/* ---------- auth ---------- */
function AuthScreen({ initial, onAuth, back }) {
  const resetToken = new URLSearchParams(location.search).get('token');
  const isReset = location.pathname.includes('reset-password') && resetToken;
  const [mode, setMode] = useState(isReset ? 'reset' : initial);
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '' });
  const [m, setM] = useState(null); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setM(null); setBusy(true);
    try {
      if (mode === 'forgot') {
        await api('/auth/forgot-password', { method: 'POST', body: { email: f.email } });
        setM({ kind: 'ok', text: 'If that email is registered, a reset link is on its way.' });
      } else if (mode === 'reset') {
        await api('/auth/reset-password', { method: 'POST', body: { token: resetToken, password: f.password } });
        history.replaceState(null, '', '/'); setMode('login'); setM({ kind: 'ok', text: 'Password updated. Please sign in.' });
      } else {
        if (mode === 'register') {
          const body = { name: f.name, email: f.email, password: f.password };
          if (f.phone) body.phone = f.phone;
          await api('/auth/register', { method: 'POST', body });
        }
        const r = await api('/auth/login', { method: 'POST', body: { email: f.email, password: f.password } });
        auth.set(r.data); onAuth(r.data);
      }
    } catch (e2) { setM({ kind: 'error', text: e2.message }); } finally { setBusy(false); }
  };
  const title = { login: 'Welcome back', register: 'Create your wallet', forgot: 'Reset your password', reset: 'Choose a new password' }[mode];
  return (
    <div className="authwrap">
      <div className="authside"><div className="logo" style={{ fontSize: 28 }}>Fin<span>Pay</span></div>
        <h2>Money made simple.</h2>
        <ul><li>Instant wallet, created on sign-up</li><li>Send money with OTP protection</li><li>Real-time spending insights</li></ul></div>
      <div className="authform"><form onSubmit={submit}>
        <a onClick={back} className="sm-t">← Back to home</a>
        <h1>{title}</h1>
        {mode === 'register' && <label>Full name<input value={f.name} onChange={set('name')} required minLength={2} /></label>}
        {mode !== 'reset' && <label>Email<input type="email" value={f.email} onChange={set('email')} required /></label>}
        {mode !== 'forgot' && <label>{mode === 'reset' ? 'New password' : 'Password'}<input type="password" value={f.password} onChange={set('password')} required /></label>}
        {mode === 'register' && <label>Phone (optional)<input value={f.phone} onChange={set('phone')} placeholder="+919876543210" /></label>}
        {(mode === 'register' || mode === 'reset') && <small className="muted">8+ characters with upper, lower, number and symbol.</small>}
        <Msg m={m} />
        <button disabled={busy}>{busy ? 'Please wait…' : { login: 'Sign in', register: 'Create account', forgot: 'Send reset link', reset: 'Update password' }[mode]}</button>
        {mode === 'login' && <a className="sm-t" onClick={() => { setMode('forgot'); setM(null); }}>Forgot password?</a>}
        <a className="sm-t" onClick={() => { setMode(mode === 'register' ? 'login' : mode === 'login' ? 'register' : 'login'); setM(null); }}>
          {mode === 'register' ? 'Have an account? Sign in' : mode === 'login' ? 'New here? Create an account' : 'Back to sign in'}</a>
      </form></div>
    </div>
  );
}

/* ---------- dashboard pages ---------- */
function Overview({ wallet, txns, go, toast }) {
  const mine = (t) => t.senderWalletId === wallet?.id && t.type !== 'DEPOSIT';
  const done = txns.filter((t) => t.status === 'COMPLETED');
  const week = Date.now() - 7 * 864e5;
  const spent = done.filter((t) => mine(t) && new Date(t.createdAt) > week).reduce((s, t) => s + Number(t.amount), 0);
  const recv = done.filter((t) => !mine(t) && new Date(t.createdAt) > week).reduce((s, t) => s + Number(t.amount), 0);
  const spend = byDay(done.filter(mine), (t) => Number(t.amount));
  return (<>
    <div className="card balance"><span>Available balance</span><b>{money(wallet?.balance)}</b>
      <div className="acts"><button onClick={() => go('add money')}>＋ Add money</button><button onClick={() => go('send')}>↗ Send</button><button onClick={() => go('withdraw')}>↓ Withdraw</button></div>
      <small>Wallet ID: <code style={{ color: '#0f172a' }}>{wallet?.id}</code> <a style={{ color: '#fff', textDecoration: 'underline' }} onClick={() => { navigator.clipboard?.writeText(wallet?.id); toast('Wallet ID copied'); }}>copy</a></small></div>
    <div className="grid3" style={{ marginBottom: 16 }}>
      <div className="card kpi"><span>Spent (7 days)</span><b className="neg">{money(spent)}</b></div>
      <div className="card kpi"><span>Received (7 days)</span><b className="pos">{money(recv)}</b></div>
      <div className="card kpi"><span>Transactions</span><b>{txns.length}</b></div>
    </div>
    <div className="two"><div className="card"><h3>Spending, last 7 days</h3><BarChart data={spend} fmt={money} /></div>
      <div className="card"><h3>Recent activity</h3>{txns.slice(0, 5).map((t) => <Row key={t.id} t={t} wallet={wallet} />)}{!txns.length && <div className="empty">No activity yet. Add money to get started.</div>}</div></div>
  </>);
}
const Row = ({ t, wallet }) => {
  const out = t.senderWalletId === wallet?.id && t.type !== 'DEPOSIT';
  return (<div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', borderBottom: '1px solid #eef1f7' }}>
    <div><div style={{ fontWeight: 600, fontSize: 14 }}>{t.description || t.type}</div><small className="muted">{dt(t.createdAt)}</small></div>
    <b className={out ? 'neg' : 'pos'}>{out ? '−' : '+'}{money(t.amount)}</b></div>);
};

function AddMoney({ onDone, toast }) {
  const [amount, setAmount] = useState(500); const [m, setM] = useState(null); const [mode, setMode] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api('/gateway/config').then((r) => setMode(r.data.mode)).catch(() => {}); }, []);
  const verify = async (body) => { await api('/gateway/verify', { method: 'POST', body }); toast('Money added to your wallet'); setM({ kind: 'ok', text: 'Payment successful' }); onDone(); };
  const pay = async () => {
    setM(null); setBusy(true);
    try {
      const o = (await api('/gateway/order', { method: 'POST', body: { amount: Number(amount) } })).data;
      if (o.mode === 'sandbox') await verify({ orderId: o.orderId, paymentId: 'sandbox_' + Date.now() });
      else {
        await new Promise((ok, no) => { if (window.Razorpay) return ok(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load Razorpay')); document.body.appendChild(s); });
        new window.Razorpay({ key: o.keyId, order_id: o.orderId, amount: o.amount * 100, currency: 'INR', name: 'FinPay',
          handler: (p) => verify({ orderId: p.razorpay_order_id, paymentId: p.razorpay_payment_id, signature: p.razorpay_signature }).catch((e) => setM({ kind: 'error', text: e.message })) }).open();
      }
    } catch (e) { setM({ kind: 'error', text: e.message }); } finally { setBusy(false); }
  };
  return (<div className="card" style={{ maxWidth: 520 }}><h3>Add money</h3>
    <label>Amount (₹)<input type="number" min="1" max="100000" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
    <div className="row" style={{ gap: 8 }}>{[500, 1000, 5000].map((v) => <button key={v} type="button" className="ghost sm" onClick={() => setAmount(v)}>₹{v}</button>)}</div>
    <button onClick={pay} disabled={busy}>{busy ? 'Processing…' : `Pay ${money(amount)}`}</button>
    <small className="muted">{mode === 'razorpay' ? 'Razorpay test mode: card 4111 1111 1111 1111.' : 'Sandbox gateway: the payment is simulated, no real money is used.'}</small><Msg m={m} /></div>);
}

function Send({ wallet, onDone, toast }) {
  const [to, setTo] = useState(''); const [amount, setAmount] = useState(''); const [note, setNote] = useState('');
  const [otp, setOtp] = useState(''); const [needOtp, setNeedOtp] = useState(false); const [demo, setDemo] = useState(''); const [m, setM] = useState(null); const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault(); setM(null); setBusy(true);
    try {
      const r = await api('/wallet/transfer', { method: 'POST', body: { receiverWalletId: to.trim(), amount: Number(amount), description: note || undefined, otp: needOtp ? otp : undefined } });
      if (r.otpRequired) { setNeedOtp(true); setDemo(r.demoOtp || ''); setM({ kind: 'info', text: r.message }); return; }
      toast('Transfer successful'); setM({ kind: 'ok', text: `Sent ${money(amount)} successfully` });
      setNeedOtp(false); setTo(''); setAmount(''); setOtp(''); setNote(''); onDone();
    } catch (e2) { setM({ kind: 'error', text: e2.message }); } finally { setBusy(false); }
  };
  return (<form className="card" style={{ maxWidth: 520 }} onSubmit={send}><h3>Send money</h3>
    <small className="muted">Your wallet ID: <code>{wallet?.id}</code>. Ask the recipient for theirs.</small>
    <label>Recipient wallet ID<input value={to} onChange={(e) => setTo(e.target.value)} required disabled={needOtp} /></label>
    <label>Amount (₹)<input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required disabled={needOtp} /></label>
    <label>Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} disabled={needOtp} /></label>
    {needOtp && <label>One-time password<input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit code" required />
      {demo && <small className="muted">Demo mode OTP: <b>{demo}</b></small>}</label>}
    <button disabled={busy}>{busy ? 'Sending…' : needOtp ? 'Confirm with OTP' : 'Send money'}</button><Msg m={m} /></form>);
}

function Withdraw({ wallet, onDone, toast }) {
  const [amount, setAmount] = useState(''); const [m, setM] = useState(null); const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setM(null); setBusy(true);
    try { await api('/wallet/withdraw', { method: 'POST', body: { amount: Number(amount), description: 'Withdrawal to bank' } });
      toast('Withdrawal successful'); setM({ kind: 'ok', text: `Withdrew ${money(amount)}` }); setAmount(''); onDone();
    } catch (e2) { setM({ kind: 'error', text: e2.message }); } finally { setBusy(false); }
  };
  return (<form className="card" style={{ maxWidth: 520 }} onSubmit={go}><h3>Withdraw to bank</h3>
    <small className="muted">Available: {money(wallet?.balance)}</small>
    <label>Amount (₹)<input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
    <button disabled={busy}>{busy ? 'Processing…' : 'Withdraw'}</button><Msg m={m} /></form>);
}

function History({ txns, wallet }) {
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [status, setStatus] = useState('');
  const rows = useMemo(() => txns.filter((t) => (!type || t.type === type) && (!status || t.status === status) &&
    (!q || `${t.description || ''} ${t.referenceId} ${t.amount}`.toLowerCase().includes(q.toLowerCase()))), [txns, q, type, status]);
  const exportCsv = () => {
    const lines = [['Date', 'Reference', 'Type', 'Status', 'Direction', 'Amount', 'Description'], ...rows.map((t) => [new Date(t.createdAt).toISOString(), t.referenceId, t.type, t.status,
      t.senderWalletId === wallet?.id && t.type !== 'DEPOSIT' ? 'OUT' : 'IN', t.amount, (t.description || '').replace(/"/g, '""')])];
    const blob = new Blob([lines.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'finpay-transactions.csv'; a.click();
  };
  return (<div className="card"><div className="row">
    <label>Search<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Description, reference…" /></label>
    <label>Type<select value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option>{['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'PAYMENT', 'REFUND'].map((x) => <option key={x}>{x}</option>)}</select></label>
    <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{['COMPLETED', 'PENDING', 'FAILED', 'REVERSED'].map((x) => <option key={x}>{x}</option>)}</select></label>
    <button className="ghost" onClick={exportCsv} style={{ flex: '0 0 auto' }}>Export CSV</button></div>
    <div className="scroll"><table><thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Status</th><th className="r">Amount</th></tr></thead>
      <tbody>{rows.map((t) => { const out = t.senderWalletId === wallet?.id && t.type !== 'DEPOSIT';
        return (<tr key={t.id}><td>{dt(t.createdAt)}</td><td>{t.type}</td><td>{t.description || '—'}</td><td><span className={`pill ${t.status}`}>{t.status}</span></td>
          <td className={'r ' + (out ? 'neg' : 'pos')}>{out ? '−' : '+'}{money(t.amount)}</td></tr>); })}
        {!rows.length && <tr><td colSpan="5" className="empty">No matching transactions.</td></tr>}</tbody></table></div></div>);
}

function Notifications({ onChange }) {
  const [items, setItems] = useState([]);
  const load = useCallback(async () => { const r = await api('/notifications?limit=50').catch(() => null); setItems(r?.data?.notifications || []); onChange(r?.data?.unreadCount || 0); }, [onChange]);
  useEffect(() => { load(); }, [load]);
  const read = async (id) => { await api(`/notifications/${id}/read`, { method: 'PATCH', body: {} }).catch(() => {}); load(); };
  const all = async () => { await api('/notifications/read-all', { method: 'PATCH', body: {} }).catch(() => {}); load(); };
  return (<div className="card"><div className="row" style={{ justifyContent: 'space-between' }}><h3 style={{ flex: 1 }}>Notifications</h3><button className="ghost sm" style={{ flex: '0 0 auto' }} onClick={all}>Mark all read</button></div>
    {items.map((n) => (<div key={n.id} className={'nt ' + (n.status === 'UNREAD' ? 'u' : '')}><div><b>{n.title}</b><div className="sm-t muted">{n.message}</div><small className="muted">{dt(n.createdAt)}</small></div>
      {n.status === 'UNREAD' && <button className="ghost sm" onClick={() => read(n.id)}>Mark read</button>}</div>))}
    {!items.length && <div className="empty">You're all caught up.</div>}</div>);
}

function Profile({ session, toast }) {
  const [p, setP] = useState({ name: session.user?.name || '', phone: '' }); const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [m1, setM1] = useState(null); const [m2, setM2] = useState(null);
  useEffect(() => { api('/users/profile').then((r) => setP({ name: r.data.name || '', phone: r.data.phone || '' })).catch(() => {}); }, []);
  const save = async (e) => { e.preventDefault(); setM1(null); try { const body = { name: p.name }; if (p.phone) body.phone = p.phone; await api('/users/profile', { method: 'PUT', body }); toast('Profile updated'); setM1({ kind: 'ok', text: 'Saved' }); } catch (x) { setM1({ kind: 'error', text: x.message }); } };
  const change = async (e) => { e.preventDefault(); setM2(null); try { await api('/users/change-password', { method: 'PUT', body: pw }); setPw({ currentPassword: '', newPassword: '' }); setM2({ kind: 'ok', text: 'Password changed' }); } catch (x) { setM2({ kind: 'error', text: x.message }); } };
  return (<div className="two">
    <form className="card" onSubmit={save}><h3>Profile</h3><label>Name<input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required /></label>
      <label>Phone<input value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} placeholder="+919876543210" /></label><button>Save changes</button><Msg m={m1} /></form>
    <form className="card" onSubmit={change}><h3>Change password</h3>
      <label>Current password<input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></label>
      <label>New password<input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></label><button>Update password</button><Msg m={m2} /></form></div>);
}

function Admin() {
  const [stats, setStats] = useState({}); const [fraud, setFraud] = useState([]); const [users, setUsers] = useState([]); const [err, setErr] = useState('');
  const load = useCallback(async () => { try {
    setStats((await api('/admin/dashboard')).data || {}); setFraud(list(await api('/admin/fraud?limit=100'))); setUsers(list(await api('/admin/users?limit=50')));
  } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);
  const resolve = async (id) => { await api(`/admin/fraud/${id}/resolve`, { method: 'PATCH', body: {} }).catch((e) => setErr(e.message)); load(); };
  const setStatus = async (id, status) => { await api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } }).catch((e) => setErr(e.message)); load(); };
  return (<>
    {err && <div className="msg error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="grid3" style={{ marginBottom: 16 }}>{Object.entries(stats).filter(([, v]) => typeof v === 'number').map(([k, v]) => (
      <div className="card kpi" key={k}><span>{k.replace(/([A-Z])/g, ' $1')}</span><b>{/revenue|volume/i.test(k) ? money(v) : v}</b></div>))}</div>
    <div className="card"><h3>Fraud alerts per day</h3><BarChart data={byDay(fraud, () => 1)} color="#dc2626" /></div>
    <div className="card"><h3>Fraud alerts</h3><div className="scroll"><table><thead><tr><th>When</th><th>Risk</th><th>Reason</th><th></th></tr></thead><tbody>
      {fraud.map((f) => (<tr key={f.id}><td>{dt(f.createdAt)}</td><td><span className={'pill ' + (f.riskScore >= 70 ? 'FAILED' : 'PENDING')}>{f.riskScore}</span></td><td>{f.reason}</td>
        <td>{f.resolved ? 'Resolved' : <button className="sm" onClick={() => resolve(f.id)}>Resolve</button>}</td></tr>))}
      {!fraud.length && <tr><td colSpan="4" className="empty">No alerts.</td></tr>}</tbody></table></div></div>
    <div className="card"><h3>Users</h3><div className="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
      {users.map((u) => (<tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td><span className={'pill ' + (u.status === 'ACTIVE' ? 'COMPLETED' : 'FAILED')}>{u.status}</span></td>
        <td>{u.role !== 'ADMIN' && (u.status === 'ACTIVE' ? <button className="sm danger" onClick={() => setStatus(u.id, 'SUSPENDED')}>Suspend</button> : <button className="sm" onClick={() => setStatus(u.id, 'ACTIVE')}>Activate</button>)}</td></tr>))}
      {!users.length && <tr><td colSpan="5" className="empty">No users.</td></tr>}</tbody></table></div></div></>);
}

/* ---------- shell ---------- */
const NAV = [['overview', '🏠'], ['add money', '＋'], ['send', '↗'], ['withdraw', '↓'], ['transactions', '☰'], ['notifications', '🔔'], ['profile', '👤']];
function Dashboard({ session, logout }) {
  const [tab, setTab] = useState('overview'); const [open, setOpen] = useState(false);
  const [wallet, setWallet] = useState(null); const [txns, setTxns] = useState([]); const [unread, setUnread] = useState(0); const [toastMsg, setToast] = useState('');
  const toast = (t) => { setToast(t); setTimeout(() => setToast(''), 3000); };
  const refresh = useCallback(async () => {
    try { setWallet((await api('/wallet')).data); setTxns(list(await api('/transactions?limit=100')));
      const n = await api('/notifications?limit=1'); setUnread(n?.data?.unreadCount || 0); } catch { /* handled in api() */ }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const isAdmin = session.user?.role === 'ADMIN';
  const nav = [...NAV, ...(isAdmin ? [['admin', '🛡️']] : [])];
  const go = (t) => { setTab(t); setOpen(false); };
  return (
    <div className="app">
      <aside className={'side' + (open ? ' open' : '')}><div className="logo">Fin<span>Pay</span></div>
        {nav.map(([t, i]) => <a key={t} className={tab === t ? 'on' : ''} onClick={() => go(t)} style={{ textTransform: 'capitalize' }}>{i} {t}</a>)}
        <div className="grow" /><a onClick={logout}>⎋ Log out</a></aside>
      <div>
        <div className="top"><div style={{ display: 'flex', alignItems: 'center' }}><button className="menu" onClick={() => setOpen(!open)}>☰</button><h2>{tab}</h2></div>
          <div className="who"><button className="bell" onClick={() => go('notifications')}>🔔{unread > 0 && <i>{unread}</i>}</button>
            <div className="avatar">{(session.user?.name || '?')[0].toUpperCase()}</div></div></div>
        <div className="page">
          {tab === 'overview' && <Overview wallet={wallet} txns={txns} go={go} toast={toast} />}
          {tab === 'add money' && <AddMoney onDone={refresh} toast={toast} />}
          {tab === 'send' && <Send wallet={wallet} onDone={refresh} toast={toast} />}
          {tab === 'withdraw' && <Withdraw wallet={wallet} onDone={refresh} toast={toast} />}
          {tab === 'transactions' && <History txns={txns} wallet={wallet} />}
          {tab === 'notifications' && <Notifications onChange={setUnread} />}
          {tab === 'profile' && <Profile session={session} toast={toast} />}
          {tab === 'admin' && isAdmin && <Admin />}
        </div></div>
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(auth.get());
  const [view, setView] = useState(location.pathname.includes('reset-password') ? 'login' : 'home');
  const logout = async () => { await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {}); auth.clear(); setSession(null); setView('home'); };
  if (session) return <Dashboard session={session} logout={logout} />;
  if (view === 'home') return <Landing go={setView} />;
  return <AuthScreen initial={view} onAuth={setSession} back={() => setView('home')} />;
}
