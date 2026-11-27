import type { Request, Response } from "express";
import * as orderService from "../services/orderService";
import { createOrderSchema, idempotencySchema, listOrdersSchema, parseBody, statusSchema } from "../validators/schemas";

export async function createOrder(req: Request, res: Response): Promise<void> {
  const key = parseBody(idempotencySchema, req.header("idempotency-key"));
  const body = parseBody(createOrderSchema, req.body);
  const result = await orderService.create(req.device!.deviceIdentifier, key, body.items);
  res.status(result.replayed ? 200 : 201).json(result);
}

export async function listOrders(req: Request, res: Response): Promise<void> {
  const query = parseBody(listOrdersSchema, req.query);
  const orders = await orderService.list({
    roomId: query.roomId,
    status: query.status,
    date: query.date,
    pending: query.pending === "true",
    limit: query.limit ?? 100,
  });
  res.json({ orders });
}

export async function getOrder(req: Request, res: Response): Promise<void> {
  res.json({ order: await orderService.get(req.params.id) });
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const body = parseBody(statusSchema, req.body);
  res.json({ order: await orderService.updateStatus(req.params.id, body.status) });
}
