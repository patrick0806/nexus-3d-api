import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  UserRole,
  users,
  type NewUser,
  type User,
} from '@config/database/schema';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, eq, like, SQL } from 'drizzle-orm';
import type {
  PaginatedResponse,
  PaginationDTO,
} from '@shared/dtos/pagination.dto';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase,
  ) {}

  async create(newUser: NewUser): Promise<User> {
    const [saved] = await this.db.insert(users).values(newUser).returning();
    return saved;
  }

  async findById(id: string): Promise<User | null> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  /** For password sign-in only. */
  async findCredentials(
    email: string,
  ): Promise<{ user: User; passwordHash: string | null } | null> {
    const user = await this.findByEmail(email);
    return user ? { user, passwordHash: user.password } : null;
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    const [row] = await this.db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    return row;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db
      .update(users)
      .set({ password: passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async delete(id: string): Promise<User | null> {
    const [user] = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning();
    return user ?? null;
  }

  async countActiveAdmins(): Promise<number> {
    return this.db.$count(
      users,
      and(eq(users.role, UserRole.ADMIN), eq(users.isActive, true)),
    );
  }

  async updateEmail(id: string, email: string): Promise<User | null> {
    const [user] = await this.db
      .update(users)
      .set({ email, emailVerified: false, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async list(
    pagination: PaginationDTO,
    filters: { isActive: boolean; name: string; role: UserRole },
  ): Promise<PaginatedResponse<Partial<User>>> {
    const conditions: SQL[] = [];
    if (filters.isActive != null) {
      conditions.push(eq(users.isActive, filters.isActive));
    }

    if (filters.role != null) {
      conditions.push(eq(users.role, filters.role));
    }

    if (filters.name) {
      conditions.push(like(users.name, `%${filters.name}%`));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const { page, pageSize } = pagination;
    const skip = (page - 1) * pageSize;
    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
        })
        .from(users)
        .where(where)
        .limit(pageSize)
        .offset(skip),
      this.db.select({ value: count() }).from(users).where(where),
    ]);

    const totalElements = Number(totalRows[0]?.value ?? 0);
    const totalPages = Math.max(0, Math.ceil(totalElements / pageSize));
    return {
      page,
      pageSize,
      totalElements,
      totalPages,
      content: rows,
    };
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const user = await this.findById(id);
    if (!user || user.email !== normalize(email)) {
      const [updated] = await this.db
        .update(users)
        .set({ emailVerified: false })
        .where(eq(users.id, id))
        .returning();
      return false;
    }
    const [updated] = await this.db
      .update(users)
      .set({ emailVerified: true })
      .where(eq(users.id, id))
      .returning();
    return updated.emailVerified;
  }
}

// As the package passes addresses to handlers: an accent typed as two code points matches the stored one.
const normalize = (email: string) =>
  email.trim().normalize('NFC').toLowerCase();
