import { db } from "@/db";
import { sql } from "drizzle-orm";

async function main() {
  console.log("Connecting to Supabase to create analytics_events table...");
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL,
      referrer TEXT NOT NULL DEFAULT 'direct',
      device TEXT NOT NULL DEFAULT 'Other',
      country TEXT NOT NULL DEFAULT 'UNKNOWN',
      visitor_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events (created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_path ON analytics_events (path);
    CREATE INDEX IF NOT EXISTS idx_analytics_referrer ON analytics_events (referrer);
    CREATE INDEX IF NOT EXISTS idx_analytics_visitor_created ON analytics_events (visitor_hash, created_at);
  `);
  console.log("Successfully created analytics_events table and indexes in Supabase!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
