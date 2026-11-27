import { deviceId } from "./device";
import type { Device, MenuItem, Order } from "./types";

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
  headers.set("X-Device-Id", deviceId());
  if (init.body) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, "NETWORK", "The ordering service could not be reached");
  }
  const text = await response.text();
  const body = text ? (JSON.parse(text) as { error?: { code?: string; message?: string } }) : {};
  if (!response.ok) {
    throw new ApiError(response.status, body.error?.code ?? "REQUEST_FAILED", body.error?.message ?? "Request failed");
  }
  return body as T;
}

export function registerDevice(): Promise<{ device: Device }> {
  return request("/api/v1/devices/register", {
    method: "POST",
    body: JSON.stringify({ deviceIdentifier: deviceId() }),
  });
}

export function fetchDevice(): Promise<{ device: Device }> {
  return request("/api/v1/devices/me");
}

export function fetchMenu(): Promise<{ items: MenuItem[] }> {
  return request("/api/v1/menu");
}

export function submitOrder(key: string, items: { menuItemId: string; quantity: number }[]): Promise<{ order: Order; replayed: boolean }> {
  return request("/api/v1/orders", {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ items }),
  });
}
