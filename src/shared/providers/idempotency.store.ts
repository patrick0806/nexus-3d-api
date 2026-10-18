import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  IdempotencyStorage,
  type IdempotencyAcquireResult,
  type IdempotencyStore,
  type IdempotencyStoredPayload,
} from '@nestjs/idempotency';
import { and, eq, gt, inArray, lte } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash } from 'node:crypto';
import type { dbRelations } from '@config/database/schema/relations';
import { idempotencyKeys } from '@config/database/schema';

@Injectable()
export class DrizzleIdempotencyStore implements IdempotencyStore {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
    storage: IdempotencyStorage,
  ) {
    storage.registerSource(this);
  }

  async acquire(
    key: string,
    owner: string,
    fingerprint: string,
    lockTtl: number,
  ): Promise<IdempotencyAcquireResult> {
    const hash = hashOf(key);
    for (let attempt = 0; attempt < 5; attempt++) {
      const now = Date.now();
      const lock = {
        fingerprint,
        owner,
        response: null,
        expiresAt: now + lockTtl,
      };
      const taken = await this.db
        .insert(idempotencyKeys)
        .values({ keyHash: hash, key, ...lock })
        .onConflictDoUpdate({
          target: idempotencyKeys.keyHash,
          set: lock,
          setWhere: lte(idempotencyKeys.expiresAt, now),
        })
        .returning({ keyHash: idempotencyKeys.keyHash });
      if (taken.length) return { state: 'acquired' };
      const [row] = await this.db
        .select()
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.keyHash, hash));
      if (row && row.expiresAt > now) {
        return row.response === null
          ? { state: 'in-flight', fingerprint: row.fingerprint }
          : {
              state: 'completed',
              fingerprint: row.fingerprint,
              response: row.response,
            };
      }
    }
    throw new Error(
      `The idempotency record for "${key}" kept changing; try again`,
    );
  }

  async complete(
    key: string,
    owner: string,
    response: IdempotencyStoredPayload,
    ttl: number,
  ): Promise<boolean> {
    const now = Date.now();
    const result = await this.db
      .update(idempotencyKeys)
      .set({ owner: null, response, expiresAt: now + ttl })
      .where(this.ownedBy(key, owner, now))
      .returning({ keyHash: idempotencyKeys.keyHash });
    return result.length === 1;
  }

  async release(key: string, owner: string): Promise<boolean> {
    const result = await this.db
      .delete(idempotencyKeys)
      .where(this.ownedBy(key, owner, Date.now()))
      .returning({ keyHash: idempotencyKeys.keyHash });
    return result.length === 1;
  }

  async extend(key: string, owner: string, lockTtl: number): Promise<boolean> {
    const now = Date.now();
    const result = await this.db
      .update(idempotencyKeys)
      .set({ expiresAt: now + lockTtl })
      .where(this.ownedBy(key, owner, now))
      .returning({ keyHash: idempotencyKeys.keyHash });
    return result.length === 1;
  }

  async prune(limit = 1000): Promise<number> {
    const now = Date.now();
    const expired = this.db
      .select({ keyHash: idempotencyKeys.keyHash })
      .from(idempotencyKeys)
      .where(lte(idempotencyKeys.expiresAt, now))
      .limit(limit);
    const result = await this.db
      .delete(idempotencyKeys)
      .where(
        and(
          inArray(idempotencyKeys.keyHash, expired),
          lte(idempotencyKeys.expiresAt, now),
        ),
      )
      .returning({ keyHash: idempotencyKeys.keyHash });
    return result.length;
  }

  private ownedBy(key: string, owner: string, now: number) {
    return and(
      eq(idempotencyKeys.keyHash, hashOf(key)),
      eq(idempotencyKeys.owner, owner),
      gt(idempotencyKeys.expiresAt, now),
    );
  }
}

function hashOf(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}
