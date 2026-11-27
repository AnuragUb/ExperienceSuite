import { Router, type NextFunction, type Request, type Response } from "express";
import * as devices from "../controllers/deviceController";
import * as menu from "../controllers/menuController";
import * as orders from "../controllers/orderController";
import { requireActiveDevice, requireKnownDevice, requireStaff } from "../middleware/auth";
import { generalLimiter, loginLimiter, orderLimiter, registerLimiter } from "../middleware/rateLimits";

function wrap(handler: (req: Request, res: Response) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

export const api = Router();

api.use(generalLimiter);

api.post("/auth/login", loginLimiter, wrap(devices.login));
api.post("/auth/logout", requireStaff, wrap(devices.logout));
api.get("/auth/session", requireStaff, wrap(devices.session));

api.post("/devices/register", registerLimiter, wrap(devices.registerDevice));
api.get("/devices/me", requireKnownDevice, wrap(devices.currentDevice));
api.get("/admin/devices", requireStaff, wrap(devices.listDevices));
api.patch("/admin/devices/:id", requireStaff, wrap(devices.updateDevice));
api.get("/admin/rooms", requireStaff, wrap(devices.listRooms));

api.get("/menu", requireActiveDevice, wrap(menu.publicMenu));
api.get("/admin/menu", requireStaff, wrap(menu.adminMenu));
api.post("/admin/menu", requireStaff, wrap(menu.createMenu));
api.patch("/admin/menu/:id", requireStaff, wrap(menu.updateMenu));

api.post("/orders", orderLimiter, requireActiveDevice, wrap(orders.createOrder));
api.get("/orders", requireStaff, wrap(orders.listOrders));
api.get("/orders/:id", requireStaff, wrap(orders.getOrder));
api.patch("/orders/:id/status", requireStaff, wrap(orders.updateStatus));
