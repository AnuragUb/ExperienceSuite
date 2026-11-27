import type { Cart, MenuItem } from "../types";

export function MenuScreen({
  items,
  cart,
  onChange,
}: {
  items: MenuItem[];
  cart: Cart;
  onChange: (id: string, quantity: number) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="center-note">
        <h2>No beverages yet</h2>
        <p className="muted">The receiving desk has not published a menu. This screen will fill in once they do.</p>
      </div>
    );
  }

  return (
    <div className="menu-grid">
      {items.map((item) => {
        const quantity = cart[item.id] ?? 0;
        return (
          <article className="drink" key={item.id}>
            <h2>{item.name}</h2>
            <p>{item.description || " "}</p>
            <div className="stepper">
              <button type="button" onClick={() => onChange(item.id, quantity - 1)} disabled={quantity === 0} aria-label={`Remove one ${item.name}`}>
                −
              </button>
              <span className="qty">{quantity}</span>
              <button type="button" onClick={() => onChange(item.id, quantity + 1)} disabled={quantity >= 20} aria-label={`Add one ${item.name}`}>
                +
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
