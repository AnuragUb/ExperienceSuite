import { pool } from "../db/pool";
import * as devicesRepository from "../repositories/devicesRepository";
import * as menuRepository from "../repositories/menuRepository";
import * as ordersRepository from "../repositories/ordersRepository";
import { emitStaff } from "../sockets/hub";
import type { OrderDto, OrderStatus } from "../types";
import { hashRequest } from "../utils/crypto";
import { HttpError, isUniqueViolation } from "../utils/errors";
import { formatOrderNumber, kolkataDate } from "../utils/time";
import { canTransition } from "../utils/transitions";

type Line = { menuItemId: string; quantity: number };

async function replay(deviceId: string, key: string, hash: string): Promise<OrderDto | null> {
  const existing = await ordersRepository.findByIdempotency(pool, deviceId, key);
  if (!existing) return null;
  if (existing.requestHash !== hash) {
    throw new HttpError(409, "IDEMPOTENCY_CONFLICT", "This submission was already used for a different order");
  }
  const order = await ordersRepository.getById(pool, existing.id);
  if (!order) return null;
  return ordersRepository.toPublicOrder(order);
}

export async function create(deviceIdentifier: string, key: string, items: Line[]): Promise<{ order: OrderDto; replayed: boolean }> {
  const hash = hashRequest(items);
  const client = await pool.connect();
  let committed = false;
  try {
    await client.query("BEGIN");
    const device = await devicesRepository.getByIdentifier(client, deviceIdentifier, true);
    if (!device) throw new HttpError(401, "DEVICE_UNKNOWN", "This tablet is not registered");
    if (!device.isActive) throw new HttpError(403, "DEVICE_INACTIVE", "This tablet is disabled");
    if (!device.paired || !device.room) {
      throw new HttpError(403, "DEVICE_UNASSIGNED", "This tablet is not assigned to a room");
    }

    const existing = await ordersRepository.findByIdempotency(client, device.id, key);
    if (existing) {
      if (existing.requestHash !== hash) {
        throw new HttpError(409, "IDEMPOTENCY_CONFLICT", "This submission was already used for a different order");
      }
      const previous = await ordersRepository.getById(client, existing.id);
      if (!previous) throw new HttpError(500, "INTERNAL", "Stored order could not be loaded");
      await client.query("COMMIT");
      return { order: ordersRepository.toPublicOrder(previous), replayed: true };
    }

    const menu = await menuRepository.getByIds(client, items.map((item) => item.menuItemId));
    const byId = new Map(menu.map((item) => [item.id, item]));
    for (const item of items) {
      const row = byId.get(item.menuItemId);
      if (!row || !row.isAvailable) {
        throw new HttpError(400, "ITEM_UNAVAILABLE", "One or more beverages are no longer available");
      }
    }

    const businessDate = kolkataDate(new Date());
    const sequence = await ordersRepository.nextSequence(client, businessDate);
    const orderId = await ordersRepository.insertOrder(client, {
      orderNumber: formatOrderNumber(businessDate, sequence),
      roomId: device.room.id,
      deviceId: device.id,
      idempotencyKey: key,
      requestHash: hash,
    });
    await ordersRepository.insertItems(
      client,
      orderId,
      items.map((item, index) => ({
        menuItemId: item.menuItemId,
        name: byId.get(item.menuItemId)!.name,
        quantity: item.quantity,
        lineNumber: index + 1,
      })),
    );
    await devicesRepository.touch(client, device.id);
    await client.query("COMMIT");
    committed = true;

    const created = await ordersRepository.getById(pool, orderId);
    if (!created) throw new HttpError(500, "INTERNAL", "Order was saved but could not be loaded");
    const order = ordersRepository.toPublicOrder(created);
    emitStaff("order.created", order);
    return { order, replayed: false };
  } catch (error) {
    if (!committed) await client.query("ROLLBACK").catch(() => undefined);
    if (isUniqueViolation(error, "orders_device_idempotency_uidx")) {
      const device = await devicesRepository.getByIdentifier(pool, deviceIdentifier);
      if (device) {
        const order = await replay(device.id, key, hash);
        if (order) return { order, replayed: true };
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function list(filters: {
  roomId?: string;
  status?: OrderStatus;
  date?: string;
  pending: boolean;
  limit: number;
}): Promise<OrderDto[]> {
  return ordersRepository.listOrders(pool, filters);
}

export async function get(id: string): Promise<OrderDto> {
  const order = await ordersRepository.getById(pool, id);
  if (!order) throw new HttpError(404, "ORDER_NOT_FOUND", "Order not found");
  return ordersRepository.toPublicOrder(order);
}

export async function updateStatus(id: string, status: OrderStatus): Promise<OrderDto> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await ordersRepository.getStatusForUpdate(client, id);
    if (!current) throw new HttpError(404, "ORDER_NOT_FOUND", "Order not found");
    if (current === status || !canTransition(current, status)) {
      throw new HttpError(409, "INVALID_TRANSITION", `Cannot move an order from ${current} to ${status}`);
    }
    await ordersRepository.setStatus(client, id, status);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }

  const order = await ordersRepository.getById(pool, id);
  if (!order) throw new HttpError(404, "ORDER_NOT_FOUND", "Order not found");
  const dto = ordersRepository.toPublicOrder(order);
  emitStaff("order.updated", dto);
  return dto;
}
