export type OrderStatus = "new" | "preparing" | "delivered" | "cancelled";

const allowed: Record<OrderStatus, OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["delivered", "cancelled", "new"],
  delivered: ["preparing"],
  cancelled: ["new"],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return allowed[from].includes(to);
}
