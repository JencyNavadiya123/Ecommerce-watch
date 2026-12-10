import { useEffect, useState, useCallback, useRef } from 'react';
import {
  LayoutDashboard, Package, ShoppingCart, Users, Ticket, Star, Tags,
  LogOut, Plus, Trash2, Save, Pencil, X, Eye, Check, TrendingUp,
  Menu, Bell, Crown, Store,
} from 'lucide-react';
import { SITE } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { formatPrice } from '../utils/price';
import { SHOP_PATH } from '../utils/hash';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'coupons', label: 'Coupons', icon: Ticket },
  { id: 'reviews', label: 'Reviews', icon: Star },
];

// Lightweight toast: any component calls notify(); AdminPanel renders it.
const notify = (message, type = 'ok') =>
  window.dispatchEvent(new CustomEvent('admin-toast', { detail: { message, type } }));

const resolveImg = (image) => {
  if (!image) return '';
  if (/^https?:\/\//.test(image) || image.startsWith('/')) return image;
  return `${SITE.productImagePath}/${/\.\w+$/.test(image) ? image : `${image}.png`}`;
};

// Generic modal.
function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="ad-modal-overlay" onMouseDown={onClose}>
      <div className={`ad-modal ${wide ? 'ad-modal-wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ad-modal-head"><h3>{title}</h3><button className="ad-icon" onClick={onClose}><X size={16} /></button></div>
        <div className="ad-modal-body">{children}</div>
      </div>
    </div>
  );
}

// Empty-state block used across dashboard panels.
function Empty({ icon: Icon, text }) {
  return <div className="ad-empty"><span className="ad-empty-ico"><Icon size={26} strokeWidth={1.5} /></span><p>{text}</p></div>;
}

const goTab = (tab) => window.dispatchEvent(new CustomEvent('admin-go', { detail: tab }));

// ---------- Dashboard ----------
function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/admin/dashboard').then(setData).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="ad-error">{err}</p>;
  if (!data) return <p className="ad-muted">Loading…</p>;
  const t = data.totals;
  const QUICK = [
    { label: 'Add product', icon: Plus, tab: 'products' },
    { label: 'View orders', icon: ShoppingCart, tab: 'orders' },
    { label: 'New coupon', icon: Ticket, tab: 'coupons' },
    { label: 'Moderate reviews', icon: Star, tab: 'reviews' },
  ];
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pending = data.recentOrders.filter((o) => o.orderStatus === 'pending').length;
  const maxRev = Math.max(1, ...data.salesByDay.map((d) => d.revenue));
  const cards = [
    { k: 'sales', label: 'Total sales', value: formatPrice(t.sales), icon: TrendingUp, note: 'All-time revenue' },
    { k: 'orders', label: 'Orders', value: t.orders, icon: ShoppingCart, note: pending ? `${pending} pending` : 'All fulfilled' },
    { k: 'customers', label: 'Customers', value: t.customers, icon: Users, note: 'Registered accounts' },
    { k: 'products', label: 'Products', value: t.products, icon: Package, note: `${data.lowStock.length} low on stock` },
  ];
  return (
    <>
      <div className="ad-hero">
        <div className="ad-hero-copy">
          <p className="eyebrow">{today}</p>
          <h2>{greet}, <span className="ad-hero-name">{user?.fullName?.split(' ')[0] || 'Admin'}</span>.</h2>
          <p className="ad-hero-sub">Here's how {SITE.name} is doing today.</p>
        </div>
        <div className="ad-hero-badges">
          {pending > 0 && <span className="ad-hero-badge ad-attn"><ShoppingCart size={14} /> {pending} order{pending > 1 ? 's' : ''} to process</span>}
          {data.lowStock.length > 0 && <span className="ad-hero-badge"><Package size={14} /> {data.lowStock.length} low stock</span>}
          {pending === 0 && data.lowStock.length === 0 && <span className="ad-hero-badge"><Check size={14} /> Everything looks good</span>}
        </div>
      </div>
      <div className="ad-stats">
        {cards.map(({ k, label, value, icon: Icon, note }) => (
          <div className={`ad-stat ad-stat-${k}`} key={k}>
            <span className="ad-stat-ico"><Icon size={18} strokeWidth={1.8} /></span>
            <span className="ad-stat-label">{label}</span>
            <strong>{value}</strong>
            <span className="ad-stat-note">{note}</span>
          </div>
        ))}
      </div>
      <section className="ad-quick">
        {QUICK.map(({ label, icon: Icon, tab }) => (
          <button className="ad-quick-tile" key={label} onClick={() => goTab(tab)}>
            <span className="ad-quick-ico"><Icon size={18} strokeWidth={1.8} /></span>
            <span>{label}</span>
            <b aria-hidden="true">→</b>
          </button>
        ))}
      </section>
      <section className="ad-panel" style={{ marginBottom: 20 }}>
        <h3>Revenue · last 7 days</h3>
        {data.salesByDay.length ? (
          <div className="ad-chart">
            {data.salesByDay.map((d) => (
              <div className="ad-bar-wrap" key={d._id} title={`${d._id}: ${formatPrice(d.revenue)}`}>
                <span className="ad-bar" style={{ height: `${Math.max(4, (d.revenue / maxRev) * 100)}%` }} />
                <small>{d._id.slice(5)}</small>
              </div>
            ))}
          </div>
        ) : (
          <div className="ad-chart-empty">
            <div className="ad-chart ad-chart-ghost" aria-hidden="true">
              {[42, 68, 34, 82, 52, 72, 48].map((h, i) => (
                <div className="ad-bar-wrap" key={i}><span className="ad-bar" style={{ height: `${h}%` }} /></div>
              ))}
            </div>
            <div className="ad-chart-empty-msg">
              <span className="ad-empty-ico"><TrendingUp size={24} strokeWidth={1.6} /></span>
              <p>No sales in the last 7 days yet — they'll chart here.</p>
            </div>
          </div>
        )}
      </section>
      <div className="ad-cols">
        <section className="ad-panel">
          <h3>Recent orders</h3>
          {data.recentOrders.length ? (
            <table className="ad-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>{data.recentOrders.map((o) => (
                <tr key={o._id}><td>{o.orderNumber}</td><td>{o.user?.fullName || '—'}</td><td>{formatPrice(o.total)}</td><td><span className={`ad-badge ad-${o.orderStatus}`}>{o.orderStatus}</span></td></tr>
              ))}</tbody></table>
          ) : <Empty icon={ShoppingCart} text="No orders yet. New customer orders will appear here." />}
        </section>
        <section className="ad-panel">
          <h3>Low stock</h3>
          {data.lowStock.length ? (
            <ul className="ad-list">{data.lowStock.map((p) => (
              <li key={p._id}><span>{p.brand} {p.name}</span><b className={p.stock === 0 ? 'ad-danger' : ''}>{p.stock} left</b></li>
            ))}</ul>
          ) : <Empty icon={Check} text="All products are well stocked." />}
        </section>
      </div>
    </>
  );
}

// ---------- Product editor (shared by Add + Edit) ----------
const BLANK = { name: '', brand: '', type: '', description: '', price: '', mrp: '', gender: 'men', stock: '', image: '', status: 'published', featured: false, newArrival: false };
function ProductForm({ initial, onSaved, onClose }) {
  const [f, setF] = useState({ ...BLANK, ...initial });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const pickImg = async (e) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    try { const [url] = await api.uploadImages(e.target.files); setF((p) => ({ ...p, image: url })); }
    catch (er) { notify(er.message, 'err'); } finally { setUploading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = {
      name: f.name, brand: f.brand, type: f.type, description: f.description, gender: f.gender,
      price: Number(f.price), mrp: Number(f.mrp || f.price), stock: Number(f.stock || 0),
      image: f.image, status: f.status, featured: f.featured, newArrival: f.newArrival,
    };
    try {
      const saved = initial?._id ? await api.put(`/products/${initial._id}`, body) : await api.post('/products', body);
      notify(initial?._id ? 'Product updated' : 'Product created');
      onSaved(saved);
      onClose();
    } catch (er) { notify(er.message, 'err'); } finally { setBusy(false); }
  };

  return (
    <form className="ad-editform" onSubmit={submit}>
      <div className="ad-grid2">
        <label>Name<input value={f.name} onChange={set('name')} required /></label>
        <label>Brand<input value={f.brand} onChange={set('brand')} required /></label>
      </div>
      <label>Type<input value={f.type} onChange={set('type')} placeholder="Blue dial · Steel bracelet" /></label>
      <label>Description<textarea value={f.description} onChange={set('description')} rows={2} /></label>
      <div className="ad-grid3">
        <label>Price<input type="number" value={f.price} onChange={set('price')} required /></label>
        <label>MRP<input type="number" value={f.mrp} onChange={set('mrp')} /></label>
        <label>Stock<input type="number" value={f.stock} onChange={set('stock')} /></label>
      </div>
      <div className="ad-grid3">
        <label>Gender
          <select value={f.gender} onChange={set('gender')}><option value="men">Men</option><option value="women">Women</option><option value="unisex">Unisex</option></select>
        </label>
        <label>Status
          <select value={f.status} onChange={set('status')}><option value="published">Published</option><option value="draft">Draft</option></select>
        </label>
        <div className="ad-checks">
          <label className="ad-check"><input type="checkbox" checked={f.featured} onChange={set('featured')} /> Featured</label>
          <label className="ad-check"><input type="checkbox" checked={f.newArrival} onChange={set('newArrival')} /> New</label>
        </div>
      </div>
      <div className="ad-imgrow">
        {f.image ? <img className="ad-thumb" src={resolveImg(f.image)} alt="" /> : <span className="ad-thumb ad-thumb-empty" />}
        <label className="ad-upload">{uploading ? 'Uploading…' : f.image ? 'Replace image' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={pickImg} /></label>
      </div>
      <div className="ad-modal-actions">
        <button type="button" className="ad-btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="ad-btn ad-btn-gold" disabled={busy || uploading}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  );
}

// ---------- Products ----------
function Products() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // product or {} for new
  const PER_PAGE = 10;

  const load = useCallback(() => api.get('/admin/products').then(setRows).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const quickSave = async (r) => {
    try { const s = await api.put(`/products/${r._id}`, { price: Number(r.price), stock: Number(r.stock), status: r.status }); setRows((rs) => rs.map((x) => (x._id === r._id ? { ...x, ...s } : x))); notify('Saved'); }
    catch (e) { notify(e.message, 'err'); }
  };
  const edit = (id, patch) => setRows((rs) => rs.map((r) => (r._id === id ? { ...r, ...patch } : r)));
  const remove = async (r) => { if (!confirm(`Delete "${r.name}"?`)) return; try { await api.del(`/products/${r._id}`); setRows((rs) => rs.filter((x) => x._id !== r._id)); notify('Deleted'); } catch (e) { notify(e.message, 'err'); } };
  const onSaved = (saved) => setRows((rs) => { const i = rs.findIndex((x) => x._id === saved._id); return i === -1 ? [saved, ...rs] : rs.map((x) => (x._id === saved._id ? saved : x)); });

  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  const filtered = q ? rows.filter((r) => `${r.brand} ${r.name} ${r.type}`.toLowerCase().includes(q.toLowerCase())) : rows;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <>
      <div className="ad-head-row">
        <input className="ad-search" placeholder="Search products…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <button className="ad-btn ad-btn-gold" onClick={() => setEditing({})}><Plus size={15} /> Add product</button>
      </div>
      <table className="ad-table">
        <thead><tr><th></th><th>Name</th><th>Brand</th><th>Price</th><th>Stock</th><th>Status</th><th className="ad-th-actions">Actions</th></tr></thead>
        <tbody>
          {pageRows.map((r) => (
            <tr key={r._id}>
              <td>{r.image ? <img className="ad-thumb" src={resolveImg(r.image)} alt="" loading="lazy" /> : <span className="ad-thumb ad-thumb-empty" />}</td>
              <td>{r.name}</td>
              <td>{r.brand}</td>
              <td><input className="ad-cell" type="number" value={r.price} onChange={(e) => edit(r._id, { price: e.target.value })} /></td>
              <td><input className="ad-cell ad-cell-sm" type="number" value={r.stock} onChange={(e) => edit(r._id, { stock: e.target.value })} /></td>
              <td>
                <select className="ad-cell" value={r.status} onChange={(e) => edit(r._id, { status: e.target.value })}>
                  <option value="published">published</option><option value="draft">draft</option>
                </select>
              </td>
              <td className="ad-row-actions">
                <button className="ad-icon" title="Quick save" onClick={() => quickSave(r)}><Save size={15} /></button>
                <button className="ad-icon" title="Edit" onClick={() => setEditing(r)}><Pencil size={15} /></button>
                <button className="ad-icon ad-icon-danger" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
              </td>
            </tr>
          ))}
          {!filtered.length && <tr><td colSpan={7} className="ad-muted" style={{ padding: 20 }}>No products match.</td></tr>}
        </tbody>
      </table>
      {filtered.length > 0 && (
        <div className="ad-pager">
          <span className="ad-pager-info">Showing {(current - 1) * PER_PAGE + 1}–{Math.min(current * PER_PAGE, filtered.length)} of {filtered.length}</span>
          <div className="ad-pager-ctrls">
            <button className="ad-pager-btn" disabled={current <= 1} onClick={() => setPage(current - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} className={`ad-pager-btn ad-pager-num${p === current ? ' is-active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="ad-pager-btn" disabled={current >= totalPages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </div>
      )}
      {editing && (
        <Modal title={editing._id ? 'Edit product' : 'Add product'} onClose={() => setEditing(null)} wide>
          <ProductForm initial={editing} onSaved={onSaved} onClose={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}

// ---------- Categories ----------
const BLANK_CAT = { name: '', description: '', image: '', status: 'active' };
function Categories() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(BLANK_CAT);
  const [uploading, setUploading] = useState(false);
  const load = useCallback(() => api.get('/categories?all=true').then(setRows).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const pickImg = async (e) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    try { const [url] = await api.uploadImages(e.target.files); setForm((p) => ({ ...p, image: url })); }
    catch (er) { notify(er.message, 'err'); } finally { setUploading(false); }
  };
  const create = async (e) => {
    e.preventDefault();
    try { await api.post('/categories', form); setForm(BLANK_CAT); notify('Category added'); load(); } catch (er) { notify(er.message, 'err'); }
  };
  const toggle = async (c) => { const status = c.status === 'active' ? 'inactive' : 'active'; try { const u = await api.put(`/categories/${c._id}`, { status }); setRows((rs) => rs.map((r) => (r._id === c._id ? u : r))); } catch (e) { notify(e.message, 'err'); } };
  const remove = async (id) => { if (!confirm('Delete category?')) return; try { await api.del(`/categories/${id}`); setRows((rs) => rs.filter((r) => r._id !== id)); notify('Deleted'); } catch (e) { notify(e.message, 'err'); } };

  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  return (
    <>
      <form className="ad-form" onSubmit={create}>
        <input placeholder="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label className="ad-upload">{uploading ? 'Uploading…' : form.image ? 'Change image' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={pickImg} /></label>
        {form.image && <img className="ad-thumb" src={resolveImg(form.image)} alt="" />}
        <button className="ad-btn ad-btn-gold" type="submit"><Plus size={15} /> Add</button>
      </form>
      {rows.length ? (
        <table className="ad-table">
          <thead><tr><th></th><th>Name</th><th>Description</th><th>Status</th><th className="ad-th-actions">Actions</th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c._id}>
              <td>{c.image ? <img className="ad-thumb" src={resolveImg(c.image)} alt="" /> : <span className="ad-thumb ad-thumb-empty" />}</td>
              <td><b>{c.name}</b></td>
              <td className="ad-muted">{c.description || '—'}</td>
              <td><span className={`ad-badge ad-${c.status}`}>{c.status}</span></td>
              <td className="ad-row-actions">
                <button className="ad-btn" onClick={() => toggle(c)}>{c.status === 'active' ? 'Deactivate' : 'Activate'}</button>
                <button className="ad-icon ad-icon-danger" onClick={() => remove(c._id)}><Trash2 size={15} /></button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      ) : <p className="ad-muted">No categories yet.</p>}
    </>
  );
}

// ---------- Orders ----------
const ORDER_STATUS = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAY_STATUS = ['pending', 'paid', 'failed', 'refunded'];
function Orders() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [view, setView] = useState(null);
  useEffect(() => { api.get('/admin/orders').then(setRows).catch((e) => setErr(e.message)); }, []);
  const apply = (o) => setRows((rs) => rs.map((r) => (r._id === o._id ? o : r)));
  const setStatus = async (id, orderStatus) => { try { apply(await api.put(`/admin/orders/${id}`, { orderStatus })); notify('Order updated'); } catch (e) { notify(e.message, 'err'); } };
  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  if (!rows.length) return <p className="ad-muted">No orders yet. Customer orders will appear here.</p>;
  return (
    <>
      <table className="ad-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th className="ad-th-actions">Actions</th></tr></thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o._id}>
              <td>{o.orderNumber}</td>
              <td>{o.user?.fullName || '—'}<br /><small className="ad-muted">{o.user?.email}</small></td>
              <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
              <td>{formatPrice(o.total)}</td>
              <td><span className={`ad-badge ad-${o.paymentStatus}`}>{o.paymentStatus}</span></td>
              <td>
                <select className="ad-cell" value={o.orderStatus} onChange={(e) => setStatus(o._id, e.target.value)}>
                  {ORDER_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
              <td><button className="ad-icon" title="View" onClick={() => setView(o)}><Eye size={15} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {view && <OrderDetail order={view} onClose={() => setView(null)} onUpdated={(o) => { apply(o); setView(o); }} />}
    </>
  );
}

function OrderDetail({ order, onClose, onUpdated }) {
  const [pay, setPay] = useState(order.paymentStatus);
  const [status, setStatus] = useState(order.orderStatus);
  const [carrier, setCarrier] = useState(order.tracking?.carrier || '');
  const [trackNo, setTrackNo] = useState(order.tracking?.trackingNumber || '');
  const save = async () => {
    try {
      const o = await api.put(`/admin/orders/${order._id}`, { paymentStatus: pay, orderStatus: status, tracking: { carrier, trackingNumber: trackNo } });
      notify('Order saved'); onUpdated(o);
    } catch (e) { notify(e.message, 'err'); }
  };
  const a = order.shippingAddress || {};
  return (
    <Modal title={`Order ${order.orderNumber}`} onClose={onClose} wide>
      <div className="ad-order-grid">
        <div>
          <h4>Items</h4>
          <table className="ad-table"><tbody>
            {order.items.map((i, idx) => (
              <tr key={idx}><td>{i.image ? <img className="ad-thumb" src={resolveImg(i.image)} alt="" /> : null}</td><td>{i.brand} {i.name}<br /><small className="ad-muted">Qty {i.quantity}{i.size ? ` · ${i.size}` : ''}{i.color ? ` · ${i.color}` : ''}</small></td><td>{formatPrice(i.price * i.quantity)}</td></tr>
            ))}
          </tbody></table>
          <div className="ad-totals">
            <div><span>Subtotal</span><b>{formatPrice(order.subtotal)}</b></div>
            {order.discount > 0 && <div><span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span><b>−{formatPrice(order.discount)}</b></div>}
            <div><span>Shipping</span><b>{order.shippingCharge ? formatPrice(order.shippingCharge) : 'Free'}</b></div>
            <div className="ad-total"><span>Total</span><b>{formatPrice(order.total)}</b></div>
          </div>
        </div>
        <div>
          <h4>Shipping</h4>
          <p className="ad-addr">{a.fullName}<br />{a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.country}</p>
          <h4>Update</h4>
          <label className="ad-fld">Order status<select value={status} onChange={(e) => setStatus(e.target.value)}>{ORDER_STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="ad-fld">Payment status<select value={pay} onChange={(e) => setPay(e.target.value)}>{PAY_STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="ad-fld">Carrier<input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. BlueDart" /></label>
          <label className="ad-fld">Tracking #<input value={trackNo} onChange={(e) => setTrackNo(e.target.value)} /></label>
          <div className="ad-modal-actions"><button className="ad-btn ad-btn-gold" onClick={save}><Check size={15} /> Save order</button></div>
        </div>
      </div>
    </Modal>
  );
}

// ---------- Customers ----------
function Customers() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/admin/customers').then(setRows).catch((e) => setErr(e.message)); }, []);
  const toggle = async (c) => { const status = c.status === 'active' ? 'disabled' : 'active'; try { const u = await api.put(`/admin/customers/${c._id}/status`, { status }); setRows((rs) => rs.map((r) => (r._id === c._id ? u : r))); notify('Customer updated'); } catch (e) { notify(e.message, 'err'); } };
  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  if (!rows.length) return <p className="ad-muted">No customers yet.</p>;
  return (
    <table className="ad-table">
      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th><th className="ad-th-actions">Actions</th></tr></thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c._id}>
            <td>{c.fullName}</td><td>{c.email}</td><td>{c.phone || '—'}</td>
            <td className="ad-muted">{new Date(c.createdAt).toLocaleDateString()}</td>
            <td><span className={`ad-badge ad-${c.status}`}>{c.status}</span></td>
            <td><button className="ad-btn" onClick={() => toggle(c)}>{c.status === 'active' ? 'Disable' : 'Enable'}</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------- Coupons ----------
const BLANK_COUPON = { code: '', discountType: 'percentage', discountValue: '', minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '' };
function Coupons() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(BLANK_COUPON);
  const load = useCallback(() => api.get('/coupons').then(setRows).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/coupons', {
        code: form.code, discountType: form.discountType, discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0), maxDiscount: Number(form.maxDiscount || 0),
        usageLimit: Number(form.usageLimit || 0), ...(form.expiresAt ? { expiresAt: form.expiresAt } : {}),
      });
      setForm(BLANK_COUPON); notify('Coupon created'); load();
    } catch (er) { notify(er.message, 'err'); }
  };
  const toggle = async (c) => { try { const u = await api.put(`/coupons/${c._id}`, { active: !c.active }); setRows((rs) => rs.map((r) => (r._id === c._id ? u : r))); } catch (e) { notify(e.message, 'err'); } };
  const remove = async (id) => { if (!confirm('Delete coupon?')) return; try { await api.del(`/coupons/${id}`); setRows((rs) => rs.filter((r) => r._id !== id)); notify('Deleted'); } catch (e) { notify(e.message, 'err'); } };
  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  return (
    <>
      <form className="ad-form" onSubmit={create}>
        <input placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
        <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}><option value="percentage">%</option><option value="fixed">₹ fixed</option></select>
        <input type="number" placeholder="Value" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} required />
        <input type="number" placeholder="Min order" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
        <input type="number" placeholder="Max discount" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
        <input type="number" placeholder="Usage limit" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
        <button className="ad-btn ad-btn-gold" type="submit"><Plus size={15} /> Add</button>
      </form>
      {rows.length ? (
        <table className="ad-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Min</th><th>Used</th><th>Active</th><th className="ad-th-actions">Actions</th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c._id}>
              <td><b>{c.code}</b></td>
              <td>{c.discountType === 'percentage' ? `${c.discountValue}%` : formatPrice(c.discountValue)}</td>
              <td>{formatPrice(c.minOrderAmount)}</td>
              <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
              <td><button className="ad-btn" onClick={() => toggle(c)}><span className={`ad-badge ad-${c.active ? 'active' : 'disabled'}`}>{c.active ? 'yes' : 'no'}</span></button></td>
              <td><button className="ad-icon ad-icon-danger" onClick={() => remove(c._id)}><Trash2 size={15} /></button></td>
            </tr>
          ))}</tbody>
        </table>
      ) : <p className="ad-muted">No coupons yet.</p>}
    </>
  );
}

// ---------- Reviews ----------
function Reviews() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/reviews').then(setRows).catch((e) => setErr(e.message)); }, []);
  const setStatus = async (id, status) => { try { await api.put(`/reviews/${id}/status`, { status }); setRows((rs) => rs.map((r) => (r._id === id ? { ...r, status } : r))); notify(`Review ${status}`); } catch (e) { notify(e.message, 'err'); } };
  const remove = async (id) => { if (!confirm('Delete review?')) return; try { await api.del(`/reviews/${id}`); setRows((rs) => rs.filter((r) => r._id !== id)); notify('Deleted'); } catch (e) { notify(e.message, 'err'); } };
  if (err) return <p className="ad-error">{err}</p>;
  if (!rows) return <p className="ad-muted">Loading…</p>;
  if (!rows.length) return <p className="ad-muted">No reviews yet.</p>;
  return (
    <table className="ad-table">
      <thead><tr><th>Product</th><th>Customer</th><th>Rating</th><th>Review</th><th>Status</th><th className="ad-th-actions">Actions</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r._id}>
            <td>{r.product?.name || '—'}</td>
            <td>{r.user?.fullName || '—'}</td>
            <td className="ad-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td>
            <td className="ad-review-text">{r.description}</td>
            <td><span className={`ad-badge ad-${r.status}`}>{r.status}</span></td>
            <td className="ad-row-actions">
              <button className="ad-btn" onClick={() => setStatus(r._id, 'approved')}>Approve</button>
              <button className="ad-btn" onClick={() => setStatus(r._id, 'rejected')}>Reject</button>
              <button className="ad-icon ad-icon-danger" onClick={() => remove(r._id)}><Trash2 size={15} /></button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const VIEWS = { dashboard: Dashboard, products: Products, categories: Categories, orders: Orders, customers: Customers, coupons: Coupons, reviews: Reviews };

function Toasts() {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);
  useEffect(() => {
    const onToast = (e) => {
      const id = ++idRef.current;
      setItems((xs) => [...xs, { id, ...e.detail }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 2600);
    };
    window.addEventListener('admin-toast', onToast);
    return () => window.removeEventListener('admin-toast', onToast);
  }, []);
  return (
    <div className="ad-toasts">
      {items.map((t) => <div key={t.id} className={`ad-toast ad-toast-${t.type}`}>{t.type === 'err' ? '⚠ ' : '✓ '}{t.message}</div>)}
    </div>
  );
}

function AdminPanel() {
  const { user, loading, isAdmin, logout } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false); // desktop icon-only mode
  const [mobileOpen, setMobileOpen] = useState(false); // mobile slide-in drawer
  const toggleSidebar = () => {
    if (window.innerWidth <= 860) setMobileOpen((o) => !o);
    else setCollapsed((c) => !c);
  };
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  // Quick-action tiles on the dashboard switch tabs via this event.
  useEffect(() => {
    const onGo = (e) => setTab(e.detail);
    window.addEventListener('admin-go', onGo);
    return () => window.removeEventListener('admin-go', onGo);
  }, []);

  // Only admins may view this panel. Anyone else is sent back to the storefront
  // we built — they never see the admin screens.
  useEffect(() => {
    if (!loading && !isAdmin) window.location.hash = SHOP_PATH;
  }, [loading, isAdmin]);

  if (loading) return <div className="ad-shell"><p className="ad-muted" style={{ padding: 40 }}>Loading…</p></div>;
  if (!isAdmin) return <div className="ad-shell"><p className="ad-muted" style={{ padding: 40 }}>Redirecting to the store…</p></div>;

  const View = VIEWS[tab];
  const active = TABS.find((t) => t.id === tab);
  const initial = (user.fullName || 'A').trim().charAt(0).toUpperCase();
  return (
    <div className={`ad-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
      <div className="ad-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      <aside className="ad-sidebar">
        <div className="ad-brand">
          <span className="ad-brand-logo"><Crown size={20} strokeWidth={1.7} /></span>
          <span className="ad-brand-text"><span className="eyebrow">{SITE.name}</span><strong>Admin</strong></span>
        </div>
        <nav>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={id === tab ? 'is-active' : ''}
              onClick={() => { setTab(id); setMobileOpen(false); }}
              title={label}
              aria-label={label}
            >
              <Icon size={19} strokeWidth={1.7} /> <span className="ad-nav-label">{label}</span>
            </button>
          ))}
        </nav>
        <div className="ad-sidebar-foot">
          <a href={SHOP_PATH} title="View store"><Store size={17} strokeWidth={1.7} /> <span className="ad-nav-label">View store</span></a>
          <button onClick={logout} title="Sign out"><LogOut size={17} strokeWidth={1.7} /> <span className="ad-nav-label">Sign out</span></button>
        </div>
      </aside>
      <main className="ad-main">
        <header className="ad-topbar">
          <div className="ad-topbar-left">
            <button className="ad-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar"><Menu size={20} /></button>
            <h1>{active.label}</h1>
          </div>
          <div className="ad-topbar-right">
            <button className="ad-bell" type="button" aria-label="Notifications"><Bell size={18} strokeWidth={1.8} /></button>
            <div className="ad-profile">
              <span className="ad-avatar">{initial}</span>
              <span className="ad-who">{user.fullName}<em>admin</em></span>
            </div>
          </div>
        </header>
        <div className="ad-content"><View /></div>
      </main>
      <Toasts />
    </div>
  );
}

export default AdminPanel;
