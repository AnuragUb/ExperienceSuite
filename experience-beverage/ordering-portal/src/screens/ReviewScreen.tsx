import type { Cart, MenuItem } from "../types";

export function ReviewScreen({
  items,
  cart,
  error,
  submitting,
  onChange,
  onBack,
  onSubmit,
}: {
  items: MenuItem[];
  cart: Cart;
  error?: string;
  submitting: boolean;
  onChange: (id: string, quantity: number) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const chosen = items.filter((item) => (cart[item.id] ?? 0) > 0);
  return (
    <section className="panel">
      <p className="eyebrow">Review</p>
      <h2>Send this order?</h2>
      {chosen.map((item) => (
        <div className="line" key={item.id}>
          <span>{item.name}</span>
          <div className="stepper">
            <button type="button" onClick={() => onChange(item.id, (cart[item.id] ?? 1) - 1)} aria-label={`Remove one ${item.name}`}>−</button>
            <span className="qty">{cart[item.id]}</span>
            <button type="button" onClick={() => onChange(item.id, (cart[item.id] ?? 0) + 1)} disabled={(cart[item.id] ?? 0) >= 20} aria-label={`Add one ${item.name}`}>+</button>
          </div>
        </div>
      ))}
      {error && <div className="error">{error}</div>}
      <div className="actions">
        <button type="button" className="secondary" onClick={onBack} disabled={submitting}>Back</button>
        <button type="button" className="primary" onClick={onSubmit} disabled={submitting || chosen.length === 0}>
          {submitting ? "Sending…" : "Submit order"}
        </button>
      </div>
    </section>
  );
}
