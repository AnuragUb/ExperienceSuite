import type { Db, OrderDto, OrderItemDto, OrderStatus, RoomDto } from "../types";

type OrderJoinRow = {
  id: string;
  order_number: string;
  status: OrderStatus;
  ordered_at: Date;
  room_id: string;
  room_name: string;
  room_code: string;
  device_id: string;
  device_name: string;
  request_hash?: string;
  item_id: string | null;
  menu_item_id: string | null;
  item_name_snapshot: string | null;
  quantity: number | null;
  line_number: number | null;
};

const orderSelect = `
  SELECT o.id, o.order_number, o.status, o.ordered_at, o.request_hash,
         r.id AS room_id, r.name AS room_name, r.code AS room_code,
         d.id AS device_id, d.device_name,
         oi.id AS item_id, oi.menu_item_id, oi.item_name_snapshot, oi.quantity, oi.line_number
  FROM orders o
  JOIN rooms r ON r.id = o.room_id
  JOIN devices d ON d.id = o.device_id
  LEFT JOIN order_items oi ON oi.order_id = o.id
`;

function groupOrders(rows: OrderJoinRow[]): Array<OrderDto & { requestHash: string }> {
  const orders = new Map<string, OrderDto & { requestHash: string }>();
  for (const row of rows) {
    let order = orders.get(row.id);
    if (!order) {
      const room: RoomDto = { id: row.room_id, name: row.room_name, code: row.room_code };
      order = {
        id: row.id,
        orderNumber: row.order_number,
        status: row.status,
        orderedAt: new Date(row.ordered_at).toISOString(),
        room,
        device: { id: row.device_id, name: row.device_name },
        items: [],
        requestHash: row.request_hash ?? "",
      };
      orders.set(row.id, order);
    }
    if (row.item_id && row.item_name_snapshot && row.quantity) {
      const item: OrderItemDto = {
        id: row.item_id,
        menuItemId: row.menu_item_id,
        name: row.item_name_snapshot,
        quantity: row.quantity,
      };
      order.items.push(item);
    }
  }
  return [...orders.values()];
}

export function toPublicOrder(order: OrderDto & { requestHash?: string }): OrderDto {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    orderedAt: order.orderedAt,
    room: order.room,
    device: order.device,
    items: order.items,
  };
}

export async function getById(db: Db, id: string): Promise<(OrderDto & { requestHash: string }) | null> {
  const result = await db.query<OrderJoinRow>(`${orderSelect} WHERE o.id = $1 ORDER BY oi.line_number ASC`, [id]);
  return groupOrders(result.rows)[0] ?? null;
}

export async function findByIdempotency(
  db: Db,
  deviceId: string,
  key: string,
): Promise<{ id: string; requestHash: string } | null> {
  const result = await db.query<{ id: string; request_hash: string }>(
    "SELECT id, request_hash FROM orders WHERE device_id = $1 AND idempotency_key = $2",
    [deviceId, key],
  );
  const row = result.rows[0];
  return row ? { id: row.id, requestHash: row.request_hash } : null;
}

export async function nextSequence(db: Db, businessDate: string): Promise<number> {
  const result = await db.query<{ last_value: number }>(
    `INSERT INTO order_counters (business_date, last_value)
     VALUES ($1::date, 1)
     ON CONFLICT (business_date)
     DO UPDATE SET last_value = order_counters.last_value + 1
     RETURNING last_value`,
    [businessDate],
  );
  return result.rows[0].last_value;
}

export async function insertOrder(
  db: Db,
  input: {
    orderNumber: string;
    roomId: string;
    deviceId: string;
    idempotencyKey: string;
    requestHash: string;
  },
): Promise<string> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO orders (order_number, room_id, device_id, idempotency_key, request_hash)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [input.orderNumber, input.roomId, input.deviceId, input.idempotencyKey, input.requestHash],
  );
  return result.rows[0].id;
}

export async function insertItems(
  db: Db,
  orderId: string,
  items: { menuItemId: string; name: string; quantity: number; lineNumber: number }[],
): Promise<void> {
  for (const item of items) {
    await db.query(
      `INSERT INTO order_items (order_id, menu_item_id, item_name_snapshot, quantity, line_number)
       VALUES ($1, $2, $3, $4, $5)`,
      [orderId, item.menuItemId, item.name, item.quantity, item.lineNumber],
    );
  }
}

export async function getStatusForUpdate(db: Db, id: string): Promise<OrderStatus | null> {
  const result = await db.query<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = $1 FOR UPDATE", [id]);
  return result.rows[0]?.status ?? null;
}

export async function setStatus(db: Db, id: string, status: OrderStatus): Promise<void> {
  await db.query("UPDATE orders SET status = $2, updated_at = now() WHERE id = $1", [id, status]);
}

export async function listOrders(
  db: Db,
  filters: { roomId?: string; status?: OrderStatus; date?: string; pending: boolean; limit: number },
): Promise<OrderDto[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.roomId) {
    params.push(filters.roomId);
    where.push(`o.room_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`o.status = $${params.length}`);
  }
  if (filters.pending) {
    where.push(`o.status IN ('new', 'preparing')`);
  }
  if (filters.date) {
    params.push(filters.date);
    const token = `$${params.length}`;
    where.push(`o.ordered_at >= (${token}::timestamp AT TIME ZONE 'Asia/Kolkata')`);
    where.push(`o.ordered_at < ((${token}::timestamp + interval '1 day') AT TIME ZONE 'Asia/Kolkata')`);
  }
  const direction = filters.pending ? "ASC" : "DESC";
  params.push(filters.limit);
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const result = await db.query<OrderJoinRow>(
    `WITH selected AS (
       SELECT o.id
       FROM orders o
       ${whereSql}
       ORDER BY o.ordered_at ${direction}
       LIMIT $${params.length}
     )
     ${orderSelect}
     JOIN selected s ON s.id = o.id
     ORDER BY o.ordered_at ${direction}, oi.line_number ASC`,
    params,
  );
  return groupOrders(result.rows).map(toPublicOrder);
}
