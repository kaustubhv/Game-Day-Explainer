import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn(
    "WARNING: DATABASE_URL is not set. Database features will be unavailable.",
  );
}

export const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : (null as unknown as pg.Pool);

pool?.on("error", (err) => {
  console.error("Unexpected database pool error:", err.message);
});

export const db = process.env.DATABASE_URL
  ? drizzle(pool, { schema })
  : (null as any);
