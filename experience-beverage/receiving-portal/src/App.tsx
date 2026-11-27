import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { ApiError, fetchOrders, fetchRooms, logout, session, updateStatus } from "./api";
import { HistoryScreen } from "./screens/HistoryScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { OrderTicket } from "./screens/QueueScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import type { Order, OrderStatus, Room } from "./types";

type Tab = "queue" | "history" | "settings";

function upsert(orders: Order[], order: Order): Order[] {
  const pending = order.status === "new" || order.status === "preparing";
  const without = orders.filter((item) => item.id !== order.id);
  if (!pending) return without;
  return [...without, order].sort((a, b) => a.orderedAt.localeCompare(b.orderedAt));
}

export function App() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>("queue");
  const [orders, setOrders] = useState<Order[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [connected, setConnected] = useState(false);
  const [deviceRevision, setDeviceRevision] = useState(0);

  const loadQueue = useCallback(async () => {
    const result = await fetchOrders("?pending=true");
    setOrders(result.orders);
  }, []);

  useEffect(() => {
    session()
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadQueue().catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load orders"));
    fetchRooms().then((result) => setRooms(result.rooms)).catch(() => undefined);
    const socket = io({ withCredentials: true });
    socket.on("connect", () => {
      setConnected(true);
      void loadQueue();
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("order.created", (order: Order) => {
      setOrders((current) => upsert(current, order));
      setNotice(`${order.room.name} sent ${order.orderNumber}`);
    });
    socket.on("order.updated", (order: Order) => {
      setOrders((current) => upsert(current, order));
    });
    socket.on("device.updated", () => setDeviceRevision((value) => value + 1));
    return () => {
      socket.close();
    };
  }, [authed, loadQueue]);

  async function changeStatus(id: string, status: OrderStatus) {
    setBusyId(id);
    setError("");
    try {
      const result = await updateStatus(id, status);
      setOrders((current) => upsert(current, result.order));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update the order");
      throw caught;
    } finally {
      setBusyId("");
    }
  }

  if (!ready) return <p className="page">Opening the desk…</p>;
  if (!authed) return <LoginScreen onSuccess={() => setAuthed(true)} />;

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <p>Experience Beverage</p>
          <h1>Receiving</h1>
        </div>
        <nav className="tabs">
          <button type="button" className={tab === "queue" ? "active" : ""} onClick={() => setTab("queue")}>Queue</button>
          <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>History</button>
          <button type="button" className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}>Settings</button>
        </nav>
        <span className="spacer" />
        <span>{connected ? "Live" : "Reconnecting"}</span>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            void logout().finally(() => setAuthed(false));
          }}
        >
          Sign out
        </button>
      </header>
      <main className="page">
        {notice && tab === "queue" && <div className="banner">{notice}</div>}
        {error && <div className="error">{error}</div>}
        {tab === "queue" && (
          orders.length === 0 ? <div className="card empty">No orders are waiting.</div> : (
            <div className="queue">
              {orders.map((order) => (
                <OrderTicket key={order.id} order={order} busy={busyId === order.id} onStatus={(id, status) => void changeStatus(id, status)} />
              ))}
            </div>
          )
        )}
        {tab === "history" && <HistoryScreen rooms={rooms} onStatus={changeStatus} />}
        {tab === "settings" && <SettingsScreen revision={deviceRevision} />}
      </main>
    </div>
  );
}
