import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { fileURLToPath } from 'node:url';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  const db = drizzle(pool);
  const migrationsFolder = fileURLToPath(
    new URL('../migrations', import.meta.url),
  );
  await migrate(db, { migrationsFolder });
} finally {
  await pool.end();
}
