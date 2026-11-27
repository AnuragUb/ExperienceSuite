import { Pool } from "pg";
import { env } from "../config/env";

export const pool = new Pool({
  host: env.pgHost,
  port: env.pgPort,
  user: env.pgUser,
  password: env.pgPassword,
  database: env.pgDatabase,
  application_name: "experience-beverage",
  max: 10,
});

pool.on("error", (error) => {
  console.error(JSON.stringify({ level: "error", msg: "postgres pool error", error: error.message }));
});
