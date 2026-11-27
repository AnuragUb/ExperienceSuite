import { formatKolkata } from "../format";
import type { Order, OrderStatus } from "../types";

const nextActions: Record<OrderStatus, { status: OrderStatus; label: string }[]> = {
  new: [
    { status: "preparing", label: "Start preparing" },
    { status: "cancelled", label: "Cancel" },
  ],
  preparing: [
    { status: "delivered", label: "Mark delivered" },
    { status: "cancelled", label: "Cancel" },
    { status: "new", label: "Back to new" },
  ],
  delivered: [{ status: "preparing", label: "Return to preparing" }],
  cancelled: [{ status: "new", label: "Restore" }],
};

export function OrderTicket({
  order,
  busy,
  onStatus,
}: {
  order: Order;
  busy: boolean;
  onStatus: (id: string, status: OrderStatus) => void;
}) {
  return (
    <article className="ticket" data-status={order.status}>
      <div className="ticket-head">
        <div>
          <h2>{order.room.name}</h2>
          <div className="number">{order.orderNumber}</div>
        </div>
        <div>
          <div className="time">{formatKolkata(order.orderedAt)}</div>
          <span className={`badge ${order.status}`}>{order.status}</span>
        </div>
      </div>
      <ul className="items">
        {order.items.map((item) => (
          <li key={item.id}>
            <span>{item.name}</span>
            <strong>× {item.quantity}</strong>
          </li>
        ))}
      </ul>
      <div className="ticket-actions">
        {nextActions[order.status].map((action) => (
          <button
            key={action.status}
            type="button"
            className={action.status === "cancelled" ? "secondary" : "primary"}
            disabled={busy}
            onClick={() => onStatus(order.id, action.status)}
          >
            {action.label}
          </button>
        ))}
      </div>
    </article>
  );
}
