import { formatKolkata } from "../format";
import type { Order } from "../types";

export function ConfirmScreen({ order, onNew }: { order: Order; onNew: () => void }) {
  return (
    <section className="confirm">
      <div className="ticket">
        <p className="eyebrow">Order sent</p>
        <h2 className="order-number">{order.orderNumber}</h2>
        <p>{order.room.name}</p>
        <p className="muted">{formatKolkata(order.orderedAt)} IST</p>
        {order.items.map((item) => (
          <div className="line" key={item.id}>
            <span>{item.name}</span>
            <strong>× {item.quantity}</strong>
          </div>
        ))}
        <div className="actions">
          <button type="button" className="primary" onClick={onNew}>New order</button>
        </div>
      </div>
    </section>
  );
}
