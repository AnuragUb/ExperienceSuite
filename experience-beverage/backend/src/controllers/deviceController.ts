import type { Request, Response } from "express";
import { env } from "../config/env";
import * as deviceService from "../services/deviceService";
import { passwordsMatch, signStaffToken } from "../utils/crypto";
import { HttpError } from "../utils/errors";
import { loginSchema, parseBody, registerDeviceSchema, updateDeviceSchema } from "../validators/schemas";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 12 * 60 * 60 * 1000,
};

export async function login(req: Request, res: Response): Promise<void> {
  const body = parseBody(loginSchema, req.body);
  if (!passwordsMatch(body.password, env.staffPassword)) {
    throw new HttpError(401, "UNAUTHENTICATED", "Incorrect password");
  }
  res.cookie("eb_staff", signStaffToken(env.tokenSecret, env.staffPassword), cookieOptions);
  res.json({ ok: true });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie("eb_staff", { path: "/", httpOnly: true, sameSite: "lax" });
  res.json({ ok: true });
}

export function session(_req: Request, res: Response): void {
  res.json({ ok: true });
}

export async function registerDevice(req: Request, res: Response): Promise<void> {
  const body = parseBody(registerDeviceSchema, req.body);
  const result = await deviceService.register(body);
  res.status(result.created ? 201 : 200).json({ device: result.device });
}

export async function currentDevice(req: Request, res: Response): Promise<void> {
  const device = await deviceService.current(req.device!.deviceIdentifier);
  res.json({ device });
}

export async function listDevices(_req: Request, res: Response): Promise<void> {
  res.json({ devices: await deviceService.list() });
}

export async function updateDevice(req: Request, res: Response): Promise<void> {
  const changes = parseBody(updateDeviceSchema, req.body);
  const device = await deviceService.update(req.params.id, changes);
  res.json({ device });
}

export async function listRooms(_req: Request, res: Response): Promise<void> {
  res.json({ rooms: await deviceService.listRooms() });
}
