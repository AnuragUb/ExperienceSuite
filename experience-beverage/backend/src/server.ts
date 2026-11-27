import http from "http";
import { Server } from "socket.io";
import { app } from "./app";
import { env } from "./config/env";
import { migrate } from "./db/migrate";
import { pool } from "./db/pool";
import { setIo } from "./sockets/hub";
import { attachReceivingSocket } from "./sockets/receiving";

async function main(): Promise<void> {
  await migrate();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: true, credentials: true },
  });
  attachReceivingSocket(io);
  setIo(io);

  server.listen(env.port, () => {
    console.log(JSON.stringify({ level: "info", msg: "listening", port: env.port }));
  });

  const shutdown = () => {
    server.close(() => {
      void pool.end();
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "startup failed";
  console.error(JSON.stringify({ level: "error", msg: "startup failed", error: message }));
  process.exit(1);
});
