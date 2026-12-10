import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShoppingBag } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { products } from '../data/products';
import { formatPrice } from '../utils/price';
import { SHOP_PATH, ORDERS_PATH } from '../utils/hash';

const bySlug = (slug) => products.find((p) => p.id === slug);
const SHIP_THRESHOLD = 5000;
const SHIP_FEE = 199;

function Checkout() {
  const { detail, subtotal, removeFromBag, addToBag, checkout, refreshCart } = useShop();
  const { user } = useAuth();

  const [address, setAddress] = useState({
    fullName: user?.fullName || '', phone: user?.phone || '',
    line1: '', line2: '', city: '', state: '', pincode: '',
  });
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null); // { code, discount }
  const [couponMsg, setCouponMsg] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  useEffect(() => { window.scrollTo({ top: 0 }); refreshCart(); }, [refreshCart]);

  const lines = useMemo(() => detail.map((d) => ({ ...d, product: bySlug(d.slug) })).filter((l) => l.product), [detail]);
  const discount = coupon?.discount || 0;
  const shipping = subtotal - discount >= SHIP_THRESHOLD || subtotal === 0 ? 0 : SHIP_FEE;
  const total = Math.max(0, subtotal - discount + shipping);

  const set = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));

  const applyCoupon = async () => {
    setCouponMsg('');
    if (!couponCode.trim()) return;
    try {
      const { api } = await import('../utils/api');
      const res = await api.post('/coupons/validate', { code: couponCode.trim(), subtotal });
      setCoupon({ code: res.code, discount: res.discount });
      setCouponMsg(`Coupon ${res.code} applied — you save ${formatPrice(res.discount)}.`);
    } catch (err) { setCoupon(null); setCouponMsg(err.message); }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setError('');
    setPlacing(true);
    try {
      const placed = await checkout({ shippingAddress: address, couponCode: coupon?.code || '', paymentMethod: 'cod' });
      setOrder(placed);
    } catch (err) { setError(err.message); }
    finally { setPlacing(false); }
  };

  // Order placed — confirmation.
  if (order) {
    return (
      <section className="co-page">
        <div className="co-success">
          <CheckCircle2 size={46} strokeWidth={1.4} />
          <p className="eyebrow">Order confirmed</p>
          <h1>Thank you, {user?.fullName?.split(' ')[0] || 'friend'}.</h1>
          <p className="co-lede">Your order <strong>{order.orderNumber}</strong> is placed. Total {formatPrice(order.total)} · Cash on delivery.</p>
          <div className="co-success-actions">
            <a className="gold-button" href={ORDERS_PATH}><span>View my orders</span><b aria-hidden="true">→</b></a>
            <a className="co-link" href={SHOP_PATH}>Continue shopping</a>
          </div>
        </div>
      </section>
    );
  }

  // Empty bag.
  if (!lines.length) {
    return (
      <section className="co-page">
        <div className="co-empty">
          <ShoppingBag size={40} strokeWidth={1.3} />
          <h1>Your bag is empty</h1>
          <p className="co-lede">Add a timepiece to begin checkout.</p>
          <a className="gold-button" href={SHOP_PATH}><span>Browse watches</span><b aria-hidden="true">→</b></a>
        </div>
      </section>
    );
  }

  return (
    <section className="co-page">
      <header className="co-head">
        <p className="eyebrow">Checkout</p>
        <h1>Complete your order</h1>
      </header>
      <div className="co-grid">
        {/* Shipping form */}
        <form className="co-form" onSubmit={placeOrder}>
          <h2>Shipping address</h2>
          <div className="co-row">
            <label>Full name<input value={address.fullName} onChange={set('fullName')} required /></label>
            <label>Phone<input value={address.phone} onChange={set('phone')} required /></label>
          </div>
          <label>Address line 1<input value={address.line1} onChange={set('line1')} required /></label>
          <label>Address line 2 <small>(optional)</small><input value={address.line2} onChange={set('line2')} /></label>
          <div className="co-row">
            <label>City<input value={address.city} onChange={set('city')} required /></label>
            <label>State<input value={address.state} onChange={set('state')} required /></label>
            <label>PIN code<input value={address.pincode} onChange={set('pincode')} required /></label>
          </div>

          <h2>Payment</h2>
          <div className="co-pay"><input type="radio" checked readOnly /> Cash on delivery</div>

          {error && <p className="co-error" role="alert">{error}</p>}
          <button className="gold-button co-place" type="submit" disabled={placing}>
            <span>{placing ? 'Placing order…' : `Place order · ${formatPrice(total)}`}</span><b aria-hidden="true">→</b>
          </button>
        </form>

        {/* Summary */}
        <aside className="co-summary">
          <h2>Your bag</h2>
          <div className="co-items">
            {lines.map((l) => (
              <div className="co-item" key={l.slug}>
                <span className="co-thumb" style={{ backgroundImage: `url("${l.product.image}")` }} aria-hidden="true" />
                <div className="co-item-info">
                  <strong>{l.product.name}</strong>
                  <small>{l.product.brand} · {formatPrice(l.price)}</small>
                  <div className="co-qty">
                    <button type="button" onClick={() => removeFromBag(l.slug)} aria-label="Remove one">−</button>
                    <span>{l.quantity}</span>
                    <button type="button" onClick={() => addToBag(l.slug)} aria-label="Add one">+</button>
                  </div>
                </div>
                <b>{formatPrice(l.price * l.quantity)}</b>
              </div>
            ))}
          </div>

          <div className="co-coupon">
            <input placeholder="Coupon code" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
            <button type="button" onClick={applyCoupon}>Apply</button>
          </div>
          {couponMsg && <p className={`co-coupon-msg ${coupon ? 'ok' : 'err'}`}>{couponMsg}</p>}

          <dl className="co-totals">
            <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>}
            <div><dt>Shipping</dt><dd>{shipping ? formatPrice(shipping) : 'Free'}</dd></div>
            <div className="co-grand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </section>
  );
}

export default Checkout;
