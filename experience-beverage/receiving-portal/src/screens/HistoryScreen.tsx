import { useEffect, useState } from "react";
import { fetchOrders } from "../api";
import { kolkataToday } from "../format";
import type { Order, OrderStatus, Room } from "../types";
import { OrderTicket } from "./QueueScreen";

export function HistoryScreen({
  rooms,
  onStatus,
}: {
  rooms: Room[];
  onStatus: (id: string, status: OrderStatus) => Promise<void>;
}) {
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState(kolkataToday());
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (roomId) params.set("roomId", roomId);
    if (status) params.set("status", status);
    if (date) params.set("date", date);
    fetchOrders(`?${params.toString()}`)
      .then((result) => {
        setOrders(result.orders);
        setError("");
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load history"));
  }, [roomId, status, date]);

  return (
    <div>
      <div className="filters">
        <label>
          Room
          <select value={roomId} onChange={(event) => setRoomId(event.target.value)}>
            <option value="">All rooms</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>{room.name}</option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="preparing">Preparing</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </div>
      {error && <div className="error">{error}</div>}
      {orders.length === 0 ? <div className="card empty">No orders match these filters.</div> : (
        <div className="queue">
          {orders.map((order) => (
            <OrderTicket
              key={order.id}
              order={order}
              busy={busyId === order.id}
              onStatus={(id, next) => {
                setBusyId(id);
                void onStatus(id, next)
                  .then(() => setOrders((current) => current.map((item) => (item.id === id ? { ...item, status: next } : item))))
                  .catch(() => undefined)
                  .finally(() => setBusyId(""));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
