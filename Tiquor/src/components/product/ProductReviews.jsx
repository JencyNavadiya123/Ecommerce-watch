import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { api } from '../../utils/api';

// Customer reviews for a product, shown inside Quick View. Lists approved
// reviews and lets the signed-in shopper submit one (goes to admin moderation).
function ProductReviews({ productId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { type, message }

  useEffect(() => {
    if (!api.enabled || !productId) { setLoading(false); return; }
    let alive = true;
    api.get(`/reviews/product/${productId}`)
      .then((rows) => { if (alive) setReviews(Array.isArray(rows) ? rows : []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [productId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { setNotice({ type: 'err', message: 'Please pick a star rating.' }); return; }
    setBusy(true);
    setNotice(null);
    try {
      await api.post('/reviews', { productId, rating, description: text.trim() });
      setNotice({ type: 'ok', message: 'Thanks! Your review was submitted and will appear once approved.' });
      setRating(0); setText('');
    } catch (err) {
      setNotice({ type: 'err', message: err.message || 'Could not submit your review.' });
    } finally {
      setBusy(false);
    }
  };

  if (!api.enabled) return null;

  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <section className="pr" aria-label="Customer reviews">
      <header className="pr-head">
        <h3>Reviews</h3>
        {avg && (
          <span className="pr-avg">
            <Star size={15} className="pr-star-fill" /> {avg}
            <small>({reviews.length})</small>
          </span>
        )}
      </header>

      {loading ? (
        <p className="pr-muted">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="pr-muted">No reviews yet — be the first to review this piece.</p>
      ) : (
        <ul className="pr-list">
          {reviews.map((r) => (
            <li className="pr-item" key={r._id}>
              <div className="pr-item-head">
                <strong>{r.user?.fullName || 'Verified buyer'}</strong>
                <span className="pr-stars" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={13} className={n <= r.rating ? 'pr-star-fill' : 'pr-star-empty'} />
                  ))}
                </span>
              </div>
              {r.description && <p className="pr-item-text">{r.description}</p>}
              <time className="pr-item-date">{new Date(r.createdAt).toLocaleDateString()}</time>
            </li>
          ))}
        </ul>
      )}

      <form className="pr-form" onSubmit={submit}>
        <p className="pr-form-label">Write a review</p>
        <div className="pr-rate" role="radiogroup" aria-label="Your rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              className="pr-rate-star"
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
            >
              <Star size={24} className={(hover || rating) >= n ? 'pr-star-fill' : 'pr-star-empty'} />
            </button>
          ))}
        </div>
        <textarea
          className="pr-textarea"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share your experience with this timepiece (optional)…"
        />
        {notice && <p className={`pr-notice pr-notice-${notice.type}`}>{notice.message}</p>}
        <button className="gold-button pr-submit" type="submit" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit review'}
        </button>
      </form>
    </section>
  );
}

export default ProductReviews;
