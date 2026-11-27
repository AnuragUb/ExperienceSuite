import type { Db, DeviceContext, RoomDto } from "../types";

type DeviceRow = {
  id: string;
  device_identifier: string;
  device_name: string;
  is_active: boolean;
  room_id: string | null;
  room_name: string | null;
  room_code: string | null;
  room_active: boolean | null;
};

function mapDevice(row: DeviceRow): DeviceContext {
  const room: RoomDto | null =
    row.room_id && row.room_name && row.room_code
      ? { id: row.room_id, name: row.room_name, code: row.room_code }
      : null;
  const roomIsActive = Boolean(row.room_active);
  return {
    id: row.id,
    deviceIdentifier: row.device_identifier,
    deviceName: row.device_name,
    isActive: row.is_active,
    room: roomIsActive ? room : null,
    paired: Boolean(room && roomIsActive),
    roomIsActive,
  };
}

const deviceSelect = `
  SELECT d.id, d.device_identifier, d.device_name, d.is_active,
         r.id AS room_id, r.name AS room_name, r.code AS room_code, r.is_active AS room_active
  FROM devices d
  LEFT JOIN rooms r ON r.id = d.room_id
`;

export async function getByIdentifier(db: Db, identifier: string, lock = false): Promise<DeviceContext | null> {
  const lockSql = lock ? " FOR UPDATE OF d" : "";
  const result = await db.query<DeviceRow>(`${deviceSelect} WHERE d.device_identifier = $1${lockSql}`, [identifier]);
  const row = result.rows[0];
  return row ? mapDevice(row) : null;
}

export async function listDevices(db: Db): Promise<DeviceContext[]> {
  const result = await db.query<DeviceRow>(`${deviceSelect} ORDER BY d.created_at ASC`);
  return result.rows.map(mapDevice);
}

export async function getById(db: Db, id: string): Promise<DeviceContext | null> {
  const result = await db.query<DeviceRow>(`${deviceSelect} WHERE d.id = $1`, [id]);
  const row = result.rows[0];
  return row ? mapDevice(row) : null;
}

export async function insertDevice(db: Db, identifier: string, name: string): Promise<DeviceContext> {
  await db.query(
    `INSERT INTO devices (device_identifier, device_name, last_seen_at)
     VALUES ($1, $2, now())`,
    [identifier, name],
  );
  const created = await getByIdentifier(db, identifier);
  if (!created) throw new Error("Device insert did not return a row");
  return created;
}

export async function touch(db: Db, id: string): Promise<void> {
  await db.query("UPDATE devices SET last_seen_at = now(), updated_at = now() WHERE id = $1", [id]);
}

export async function updateDevice(
  db: Db,
  id: string,
  changes: { roomId?: string | null; deviceName?: string; isActive?: boolean },
): Promise<void> {
  const sets: string[] = ["updated_at = now()"];
  const params: unknown[] = [];
  if (changes.roomId !== undefined) {
    params.push(changes.roomId);
    sets.push(`room_id = $${params.length}`);
  }
  if (changes.deviceName !== undefined) {
    params.push(changes.deviceName);
    sets.push(`device_name = $${params.length}`);
  }
  if (changes.isActive !== undefined) {
    params.push(changes.isActive);
    sets.push(`is_active = $${params.length}`);
  }
  params.push(id);
  await db.query(`UPDATE devices SET ${sets.join(", ")} WHERE id = $${params.length}`, params);
}
