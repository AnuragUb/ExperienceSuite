import type { DeviceContext } from "../types";

declare global {
  namespace Express {
    interface Request {
      device?: DeviceContext;
    }
  }
}

export {};
