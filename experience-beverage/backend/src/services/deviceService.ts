import { pool } from "../db/pool";
import * as devicesRepository from "../repositories/devicesRepository";
import * as roomsRepository from "../repositories/roomsRepository";
import type { DeviceContext, DeviceDto, RoomDto } from "../types";
import { HttpError, isUniqueViolation } from "../utils/errors";
import { emitStaff } from "../sockets/hub";

export function toDeviceDto(device: DeviceContext): DeviceDto {
  return {
    id: device.id,
    deviceIdentifier: device.deviceIdentifier,
    deviceName: device.deviceName,
    isActive: device.isActive,
    room: device.room,
    paired: device.paired,
  };
}

export async function register(input: {
  deviceIdentifier: string;
  deviceName?: string;
}): Promise<{ device: DeviceDto; created: boolean }> {
  const existing = await devicesRepository.getByIdentifier(pool, input.deviceIdentifier);
  if (existing) {
    await devicesRepository.touch(pool, existing.id);
    const device = toDeviceDto({ ...existing });
    emitStaff("device.updated", device);
    return { device, created: false };
  }

  try {
    const created = await devicesRepository.insertDevice(pool, input.deviceIdentifier, input.deviceName?.trim() || "New tablet");
    const device = toDeviceDto(created);
    emitStaff("device.updated", device);
    return { device, created: true };
  } catch (error) {
    if (!isUniqueViolation(error, "devices_device_identifier_key")) throw error;
    const raced = await devicesRepository.getByIdentifier(pool, input.deviceIdentifier);
    if (!raced) throw error;
    await devicesRepository.touch(pool, raced.id);
    return { device: toDeviceDto(raced), created: false };
  }
}

export async function current(identifier: string): Promise<DeviceDto> {
  const device = await devicesRepository.getByIdentifier(pool, identifier);
  if (!device) throw new HttpError(401, "DEVICE_UNKNOWN", "This tablet is not registered");
  await devicesRepository.touch(pool, device.id);
  return toDeviceDto(device);
}

export async function list(): Promise<DeviceDto[]> {
  const devices = await devicesRepository.listDevices(pool);
  return devices.map(toDeviceDto);
}

export async function listRooms(): Promise<RoomDto[]> {
  const rooms = await roomsRepository.listRooms(pool);
  return rooms.filter((room) => room.isActive).map(({ id, name, code }) => ({ id, name, code }));
}

export async function update(
  id: string,
  changes: { roomId?: string | null; deviceName?: string; isActive?: boolean },
): Promise<DeviceDto> {
  if (changes.roomId) {
    const room = await roomsRepository.getRoom(pool, changes.roomId);
    if (!room) throw new HttpError(404, "ROOM_NOT_FOUND", "Room not found");
    if (!room.isActive) throw new HttpError(400, "ROOM_INACTIVE", "That room is not active");
  }
  const existing = await devicesRepository.getById(pool, id);
  if (!existing) throw new HttpError(404, "DEVICE_NOT_FOUND", "Tablet not found");
  await devicesRepository.updateDevice(pool, id, changes);
  const updated = await devicesRepository.getById(pool, id);
  if (!updated) throw new HttpError(404, "DEVICE_NOT_FOUND", "Tablet not found");
  const device = toDeviceDto(updated);
  emitStaff("device.updated", device);
  return device;
}

export async function requireDevice(identifier: string): Promise<DeviceContext> {
  const device = await devicesRepository.getByIdentifier(pool, identifier);
  if (!device) throw new HttpError(401, "DEVICE_UNKNOWN", "This tablet is not registered");
  return device;
}
