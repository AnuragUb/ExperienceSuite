import type { Server } from "socket.io";
import { env } from "../config/env";
import { readCookie, verifyStaffToken } from "../utils/crypto";

export function attachReceivingSocket(io: Server): void {
  io.use((socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, "eb_staff");
    if (!token || !verifyStaffToken(env.tokenSecret, env.staffPassword, token)) {
      next(new Error("UNAUTHENTICATED"));
      return;
    }
    next();
  });

  io.on("connection", (socket) => {
    socket.join("staff");
    socket.on("disconnect", () => undefined);
  });
}
