import { readdir, readFile } from "fs/promises";
import path from "path";
import { pool } from "./pool";

async function migrationsDirectory(): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), "database/migrations"),
    path.resolve(__dirname, "../../database/migrations"),
  ];
  for (const candidate of candidates) {
    try {
      await readdir(candidate);
      return candidate;
    } catch {
      continue;
    }
  }
  throw new Error("Could not find database/migrations");
}

export async function migrate(): Promise<void> {
  const directory = await migrationsDirectory();
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
    for (const filename of files) {
      const existing = await client.query("SELECT 1 FROM schema_migrations WHERE filename = $1", [filename]);
      if (existing.rowCount) continue;
      const sql = await readFile(path.join(directory, filename), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
        await client.query("COMMIT");
        console.log(JSON.stringify({ level: "info", msg: "applied migration", filename }));
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    client.release();
  }
}
