import { useEffect, useState } from 'react';
import { Package, Star } from 'lucide-react';
import { api } from '../utils/api';
import { formatPrice } from '../utils/price';
import { SHOP_PATH } from '../utils/hash';
import ReviewModal from './product/ReviewModal';

const STATUS_STEP = { pending: 1, processing: 2, shipped: 3, delivered: 4, cancelled: 0 };

function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');
  const [reviewItem, setReviewItem] = useState(null);
  const [reviewed, setReviewed] = useState({}); // product id -> true once submitted this session
  useEffect(() => {
    window.scrollTo({ top: 0 });
    api.get('/orders/my-orders').then(setOrders).catch((e) => setErr(e.message));
  }, []);

  return (
    <section className="co-page">
      <header className="co-head"><p className="eyebrow">Account</p><h1>My orders</h1></header>
      {err && <p className="co-error">{err}</p>}
      {!orders && !err && <p className="co-lede">Loading…</p>}
      {orders && orders.length === 0 && (
        <div className="co-empty">
          <Package size={40} strokeWidth={1.3} />
          <h1>No orders yet</h1>
          <a className="gold-button" href={SHOP_PATH}><span>Start shopping</span><b aria-hidden="true">→</b></a>
        </div>
      )}
      {orders && orders.length > 0 && (
        <div className="mo-list">
          {orders.map((o) => (
            <article className="mo-card" key={o._id}>
              <div className="mo-top">
                <div>
                  <strong>{o.orderNumber}</strong>
                  <small>{new Date(o.createdAt).toLocaleDateString()} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)</small>
                </div>
                <span className={`mo-status mo-${o.orderStatus}`}>{o.orderStatus}</span>
              </div>
              <div className="mo-items">
                {o.items.map((i, idx) => (
                  <div className="mo-item" key={idx}>
                    {i.image && <span className="co-thumb" style={{ backgroundImage: `url("${/^https?:|^\//.test(i.image) ? i.image : `/images/products/${i.image}`}")` }} aria-hidden="true" />}
                    <span>{i.brand} {i.name}<small>Qty {i.quantity} · {formatPrice(i.price)}</small></span>
                    {i.product && o.orderStatus !== 'cancelled' && (
                      reviewed[i.product]
                        ? <span className="mo-reviewed"><Star size={14} className="pr-star-fill" /> Review sent</span>
                        : <button className="mo-review-btn" type="button" onClick={() => setReviewItem(i)}>
                            <Star size={14} /> Write a review
                          </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mo-foot">
                {o.orderStatus !== 'cancelled' && (
                  <div className="mo-track">
                    {['pending', 'processing', 'shipped', 'delivered'].map((s, i) => (
                      <span key={s} className={STATUS_STEP[o.orderStatus] > i ? 'done' : ''}>{s}</span>
                    ))}
                  </div>
                )}
                <b>{formatPrice(o.total)}</b>
              </div>
              {o.tracking?.trackingNumber && <p className="mo-tracking">Tracking: {o.tracking.carrier} {o.tracking.trackingNumber}</p>}
            </article>
          ))}
        </div>
      )}
      {reviewItem && (
        <ReviewModal
          item={reviewItem}
          onClose={() => setReviewItem(null)}
          onSubmitted={() => setReviewed((r) => ({ ...r, [reviewItem.product]: true }))}
        />
      )}
    </section>
  );
}

export default MyOrders;
