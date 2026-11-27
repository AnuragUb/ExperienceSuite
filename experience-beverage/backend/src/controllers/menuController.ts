import type { Request, Response } from "express";
import * as menuService from "../services/menuService";
import { menuUpdateSchema, menuWriteSchema, parseBody } from "../validators/schemas";

export async function publicMenu(_req: Request, res: Response): Promise<void> {
  res.json({ items: await menuService.listPublic() });
}

export async function adminMenu(_req: Request, res: Response): Promise<void> {
  res.json({ items: await menuService.listAdmin() });
}

export async function createMenu(req: Request, res: Response): Promise<void> {
  const body = parseBody(menuWriteSchema, req.body);
  const item = await menuService.create(body);
  res.status(201).json({ item });
}

export async function updateMenu(req: Request, res: Response): Promise<void> {
  const body = parseBody(menuUpdateSchema, req.body);
  const item = await menuService.update(req.params.id, body);
  res.json({ item });
}
