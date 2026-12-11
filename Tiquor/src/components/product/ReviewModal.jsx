import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { api } from '../../utils/api';

// Lightweight "Write a review" modal, opened from My Orders for a purchased item.
// Posts to /reviews (goes to admin moderation). `item` carries { product, name, brand, image }.
function ReviewModal({ item, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { setError('Please pick a star rating.'); return; }
    setBusy(true); setError('');
    try {
      await api.post('/reviews', { productId: item.product, rating, description: text.trim() });
      onSubmitted?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit your review.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rv-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="rv-modal" role="dialog" aria-modal="true" aria-label="Write a review" onMouseDown={(e) => e.stopPropagation()}>
        <button className="rv-close" type="button" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.6} /></button>
        <p className="eyebrow">Write a review</p>
        <h2 className="rv-title">{item.brand} {item.name}</h2>

        <form className="rv-form" onSubmit={submit}>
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
                <Star size={30} className={(hover || rating) >= n ? 'pr-star-fill' : 'pr-star-empty'} />
              </button>
            ))}
          </div>
          <textarea
            className="pr-textarea"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="How is the watch? Share your experience…"
          />
          {error && <p className="pr-notice pr-notice-err">{error}</p>}
          <button className="gold-button pr-submit" type="submit" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit review'}
          </button>
          <p className="rv-note">Your review appears on the site once it's approved.</p>
        </form>
      </div>
    </div>
  );
}

export default ReviewModal;
