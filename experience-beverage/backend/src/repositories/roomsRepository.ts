import type { Db, RoomDto } from "../types";

type RoomRow = {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
};

function mapRoom(row: RoomRow): RoomDto & { isActive: boolean } {
  return { id: row.id, name: row.name, code: row.code, isActive: row.is_active };
}

export async function listRooms(db: Db): Promise<Array<RoomDto & { isActive: boolean }>> {
  const result = await db.query<RoomRow>(
    "SELECT id, name, code, is_active FROM rooms ORDER BY name ASC",
  );
  return result.rows.map(mapRoom);
}

export async function getRoom(db: Db, id: string): Promise<(RoomDto & { isActive: boolean }) | null> {
  const result = await db.query<RoomRow>(
    "SELECT id, name, code, is_active FROM rooms WHERE id = $1",
    [id],
  );
  const row = result.rows[0];
  return row ? mapRoom(row) : null;
}
