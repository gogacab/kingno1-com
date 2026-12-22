import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ...(process.env.VERCEL
    ? {
        // Each Vercel function instance has its own pool. Keep the per-instance
        // limit low so concurrent serverless instances do not exhaust Postgres.
        max: 1,
        idleTimeoutMillis: 5_000,
        connectionTimeoutMillis: 5_000,
        allowExitOnIdle: true,
      }
    : {}),
});
export const db = drizzle(pool, { schema });

export * from "./schema";
