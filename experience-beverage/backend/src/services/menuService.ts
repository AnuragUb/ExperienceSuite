import { pool } from "../db/pool";
import * as menuRepository from "../repositories/menuRepository";
import type { MenuDto, PublicMenuItem } from "../types";
import { HttpError } from "../utils/errors";

function blankToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

export async function listPublic(): Promise<PublicMenuItem[]> {
  const items = await menuRepository.listMenu(pool, true);
  return items.map(({ id, name, description, displayOrder }) => ({ id, name, description, displayOrder }));
}

export async function listAdmin(): Promise<MenuDto[]> {
  return menuRepository.listMenu(pool, false);
}

export async function create(input: {
  name: string;
  description?: string | null;
  isAvailable?: boolean;
  displayOrder?: number;
}): Promise<MenuDto> {
  return menuRepository.insertMenu(pool, {
    name: input.name.trim(),
    description: blankToNull(input.description),
    isAvailable: input.isAvailable ?? true,
    displayOrder: input.displayOrder ?? 0,
  });
}

export async function update(
  id: string,
  changes: { name?: string; description?: string | null; isAvailable?: boolean; displayOrder?: number },
): Promise<MenuDto> {
  const updated = await menuRepository.updateMenu(pool, id, {
    ...changes,
    name: changes.name?.trim(),
    description: changes.description === undefined ? undefined : blankToNull(changes.description),
  });
  if (!updated) throw new HttpError(404, "MENU_NOT_FOUND", "Beverage not found");
  return updated;
}
