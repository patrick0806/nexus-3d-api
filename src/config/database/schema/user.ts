import { sql } from 'drizzle-orm';
import { boolean, date, index, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export enum UserRole {
    USER = 'USER',
    ADMIN = 'ADMIN'
}

export const userRoleEnum = pgEnum('user_role', [
    UserRole.USER,
    UserRole.ADMIN,
]);

export const users = pgTable('users', {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    cpf: varchar('cpf', { length: 14 }).unique(),
    birthdate: date('birthdate'),
    phoneNumber: varchar('phone_number', { length: 20 }),
    asaasCustomerId: varchar('asaas_customer_id', { length: 100 }).unique(),
    password: varchar('password', { length: 255 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    role: userRoleEnum('role')
        .notNull()
        .default(UserRole.USER),
    createdAt: timestamp('created_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
}, (t) => [
    index("email_idx").on(t.email),
    index("role_idx").on(t.role),
])

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
