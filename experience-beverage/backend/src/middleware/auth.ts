import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import * as deviceService from "../services/deviceService";
import { readCookie, verifyStaffToken } from "../utils/crypto";
import { HttpError } from "../utils/errors";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function requireKnownDevice(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const identifier = req.header("x-device-id") ?? "";
    if (!uuidPattern.test(identifier)) {
      throw new HttpError(401, "DEVICE_UNKNOWN", "Missing device identity");
    }
    req.device = await deviceService.requireDevice(identifier);
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireActiveDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireKnownDevice(req, res, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }
    if (!req.device?.isActive) {
      next(new HttpError(403, "DEVICE_INACTIVE", "This tablet is disabled"));
      return;
    }
    next();
  });
}

export function requireStaff(req: Request, _res: Response, next: NextFunction): void {
  const token = readCookie(req.header("cookie"), "eb_staff");
  if (!token || !verifyStaffToken(env.tokenSecret, env.staffPassword, token)) {
    next(new HttpError(401, "UNAUTHENTICATED", "Sign in required"));
    return;
  }
  next();
}
