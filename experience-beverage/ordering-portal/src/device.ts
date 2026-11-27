import { randomUUID } from "./uuid";

const KEY = "experience-beverage.deviceId";

export function deviceId(): string {
  const existing = localStorage.getItem(KEY);
  if (existing) return existing;
  const created = randomUUID();
  localStorage.setItem(KEY, created);
  return created;
}

export function shortCode(identifier: string): string {
  return identifier.slice(0, 8).toUpperCase();
}
