import type { Db, MenuDto } from "../types";

type MenuRow = {
  id: string;
  name: string;
  description: string | null;
  is_available: boolean;
  display_order: number;
};

function mapMenu(row: MenuRow): MenuDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isAvailable: row.is_available,
    displayOrder: row.display_order,
  };
}

export async function listMenu(db: Db, availableOnly: boolean): Promise<MenuDto[]> {
  const where = availableOnly ? "WHERE is_available = true" : "";
  const result = await db.query<MenuRow>(
    `SELECT id, name, description, is_available, display_order
     FROM menu_items
     ${where}
     ORDER BY display_order ASC, name ASC`,
  );
  return result.rows.map(mapMenu);
}

export async function getByIds(db: Db, ids: string[]): Promise<MenuDto[]> {
  const result = await db.query<MenuRow>(
    `SELECT id, name, description, is_available, display_order
     FROM menu_items
     WHERE id = ANY($1::uuid[])`,
    [ids],
  );
  return result.rows.map(mapMenu);
}

export async function insertMenu(
  db: Db,
  input: { name: string; description: string | null; isAvailable: boolean; displayOrder: number },
): Promise<MenuDto> {
  const result = await db.query<MenuRow>(
    `INSERT INTO menu_items (name, description, is_available, display_order)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, description, is_available, display_order`,
    [input.name, input.description, input.isAvailable, input.displayOrder],
  );
  return mapMenu(result.rows[0]);
}

export async function updateMenu(
  db: Db,
  id: string,
  changes: { name?: string; description?: string | null; isAvailable?: boolean; displayOrder?: number },
): Promise<MenuDto | null> {
  const sets: string[] = ["updated_at = now()"];
  const params: unknown[] = [];
  if (changes.name !== undefined) {
    params.push(changes.name);
    sets.push(`name = $${params.length}`);
  }
  if (changes.description !== undefined) {
    params.push(changes.description);
    sets.push(`description = $${params.length}`);
  }
  if (changes.isAvailable !== undefined) {
    params.push(changes.isAvailable);
    sets.push(`is_available = $${params.length}`);
  }
  if (changes.displayOrder !== undefined) {
    params.push(changes.displayOrder);
    sets.push(`display_order = $${params.length}`);
  }
  params.push(id);
  const result = await db.query<MenuRow>(
    `UPDATE menu_items SET ${sets.join(", ")} WHERE id = $${params.length}
     RETURNING id, name, description, is_available, display_order`,
    params,
  );
  const row = result.rows[0];
  return row ? mapMenu(row) : null;
}
