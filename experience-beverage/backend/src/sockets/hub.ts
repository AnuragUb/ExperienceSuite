import type { Server } from "socket.io";

let io: Server | null = null;

export function setIo(server: Server): void {
  io = server;
}

export function emitStaff(event: string, payload: unknown): void {
  io?.to("staff").emit(event, payload);
}
