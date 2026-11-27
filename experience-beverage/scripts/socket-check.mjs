import { io } from "socket.io-client";

const base = process.env.RECEIVING_URL ?? "http://receiving-portal";
const password = process.env.STAFF_PASSWORD;
const tablet = crypto.randomUUID();

async function api(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { "content-type": "application/json", ...(options.headers ?? {}) },
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(`${response.status} ${text}`);
  const cookie = response.headers.getSetCookie?.() ?? [];
  return { body, cookie: cookie.map((item) => item.split(";")[0]).join("; ") };
}

const login = await api("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ password }) });
const cookie = login.cookie;
if (!cookie.includes("eb_staff")) throw new Error("missing staff cookie");

const rooms = await api("/api/v1/admin/rooms", { headers: { cookie } });
const executive = rooms.body.rooms.find((room) => room.code === "executive");
const registered = await api("/api/v1/devices/register", {
  method: "POST",
  body: JSON.stringify({ deviceIdentifier: tablet, deviceName: "Socket tablet" }),
});
await api(`/api/v1/admin/devices/${registered.body.device.id}`, {
  method: "PATCH",
  headers: { cookie },
  body: JSON.stringify({ roomId: executive.id, deviceName: "Socket tablet" }),
});
const menu = await api("/api/v1/menu", { headers: { "x-device-id": tablet } });
const item = menu.body.items[0];

const seen = new Promise((resolve, reject) => {
  const socket = io(base, { extraHeaders: { cookie }, transports: ["websocket"] });
  const timer = setTimeout(() => reject(new Error("socket timeout")), 8000);
  socket.on("connect_error", (error) => reject(error));
  socket.on("order.created", (order) => {
    clearTimeout(timer);
    socket.close();
    resolve(order.orderNumber);
  });
});

await api("/api/v1/orders", {
  method: "POST",
  headers: { "x-device-id": tablet, "idempotency-key": crypto.randomUUID() },
  body: JSON.stringify({ items: [{ menuItemId: item.id, quantity: 1 }] }),
});

const orderNumber = await seen;
console.log(`SOCKET_OK ${orderNumber}`);
