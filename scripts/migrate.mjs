import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  const db = drizzle(pool);
  const packagedMigrationsFolder = fileURLToPath(
    new URL('../migrations', import.meta.url),
  );
  const sourceMigrationsFolder = fileURLToPath(
    new URL('../src/config/database/migrations', import.meta.url),
  );
  const migrationsFolder = existsSync(packagedMigrationsFolder)
    ? packagedMigrationsFolder
    : sourceMigrationsFolder;
  await migrate(db, { migrationsFolder });
} finally {
  await pool.end();
}
