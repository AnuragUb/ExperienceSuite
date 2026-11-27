import type { Device, MenuItem, Order, OrderStatus, Room } from "./types";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers, credentials: "include" });
  } catch {
    throw new ApiError(0, "NETWORK", "The receiving service could not be reached");
  }
  const text = await response.text();
  const body = text ? (JSON.parse(text) as { error?: { code?: string; message?: string } }) : {};
  if (!response.ok) {
    throw new ApiError(response.status, body.error?.code ?? "REQUEST_FAILED", body.error?.message ?? "Request failed");
  }
  return body as T;
}

export const login = (password: string) =>
  request<{ ok: boolean }>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ password }) });

export const logout = () => request<{ ok: boolean }>("/api/v1/auth/logout", { method: "POST" });

export const session = () => request<{ ok: boolean }>("/api/v1/auth/session");

export const fetchOrders = (query: string) => request<{ orders: Order[] }>(`/api/v1/orders${query}`);

export const updateStatus = (id: string, status: OrderStatus) =>
  request<{ order: Order }>(`/api/v1/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });

export const fetchDevices = () => request<{ devices: Device[] }>("/api/v1/admin/devices");

export const fetchRooms = () => request<{ rooms: Room[] }>("/api/v1/admin/rooms");

export const updateDevice = (id: string, body: { roomId?: string | null; deviceName?: string; isActive?: boolean }) =>
  request<{ device: Device }>(`/api/v1/admin/devices/${id}`, { method: "PATCH", body: JSON.stringify(body) });

export const fetchMenu = () => request<{ items: MenuItem[] }>("/api/v1/admin/menu");

export const createMenuItem = (body: { name: string; description?: string; displayOrder?: number }) =>
  request<{ item: MenuItem }>("/api/v1/admin/menu", { method: "POST", body: JSON.stringify(body) });

export const updateMenuItem = (id: string, body: Partial<Pick<MenuItem, "name" | "description" | "isAvailable" | "displayOrder">>) =>
  request<{ item: MenuItem }>(`/api/v1/admin/menu/${id}`, { method: "PATCH", body: JSON.stringify(body) });
