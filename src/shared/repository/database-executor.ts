import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase, NodePgTransaction } from 'drizzle-orm/node-postgres';

/** A database handle or transaction that can execute Drizzle queries. */
export type DatabaseExecutor =
    | NodePgDatabase<typeof dbRelations>
    | NodePgTransaction<typeof dbRelations>;
