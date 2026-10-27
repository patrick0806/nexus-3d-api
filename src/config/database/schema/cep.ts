import { index, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const cepAddresses = pgTable(
  'cep_addresses',
  {
    cep: varchar('cep', { length: 8 }).primaryKey(),
    state: varchar('state', { length: 2 }).notNull(),
    city: varchar('city', { length: 150 }).notNull(),
    neighborhood: varchar('neighborhood', { length: 150 }).notNull(),
    street: varchar('street', { length: 255 }).notNull(),
    service: varchar('service', { length: 50 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('cep_addresses_cep_idx').on(table.cep)],
);

export type CepAddress = typeof cepAddresses.$inferSelect;
export type NewCepAddress = typeof cepAddresses.$inferInsert;
