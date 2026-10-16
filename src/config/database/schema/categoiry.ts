import { sql } from 'drizzle-orm';
import { boolean, date, index, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const categories = pgTable('categories', {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    name: varchar('name', { length: 100 }),
    slug: varchar('slug', { length: 150 }).unique(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
}, (t) => [
    index('slug_idx').on(t.slug)
])

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;