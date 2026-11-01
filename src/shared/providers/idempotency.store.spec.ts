import { describe, expect, it, vi } from 'vitest';
import { DrizzleIdempotencyStore } from './idempotency.store';

function makeStore() {
  const storage = { registerSource: vi.fn() };
  const db = {
    insert: vi.fn(),
    select: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  return {
    store: new DrizzleIdempotencyStore(db as never, storage as never),
    db,
    storage,
  };
}

function mutationChain(result: unknown[]) {
  const query = {
    values: vi.fn(),
    onConflictDoUpdate: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  query.values.mockReturnValue(query);
  query.onConflictDoUpdate.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  return query;
}

function selectChain(result: unknown[]) {
  const query = {
    from: vi.fn(),
    where: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  return query;
}

describe('DrizzleIdempotencyStore', () => {
  it('registers itself and acquires a new idempotency key', async () => {
    const mocks = makeStore();
    const insert = mutationChain([{ keyHash: 'hash' }]);
    mocks.db.insert.mockReturnValue(insert);

    await expect(
      mocks.store.acquire('checkout-key', 'owner-1', 'fingerprint', 30_000),
    ).resolves.toEqual({ state: 'acquired' });

    expect(mocks.storage.registerSource).toHaveBeenCalledWith(mocks.store);
    expect(insert.values).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'checkout-key',
        owner: 'owner-1',
        fingerprint: 'fingerprint',
        response: null,
        expiresAt: expect.any(Number),
      }),
    );
  });

  it('returns in-flight and completed states for an existing key', async () => {
    const inFlight = makeStore();
    inFlight.db.insert.mockReturnValue(mutationChain([]));
    inFlight.db.select.mockReturnValue(
      selectChain([
        {
          expiresAt: Date.now() + 10_000,
          fingerprint: 'fingerprint',
          response: null,
        },
      ]),
    );
    await expect(
      inFlight.store.acquire('checkout-key', 'owner-2', 'fingerprint', 30_000),
    ).resolves.toEqual({ state: 'in-flight', fingerprint: 'fingerprint' });

    const completed = makeStore();
    completed.db.insert.mockReturnValue(mutationChain([]));
    completed.db.select.mockReturnValue(
      selectChain([
        {
          expiresAt: Date.now() + 10_000,
          fingerprint: 'fingerprint',
          response: { statusCode: 201, body: { id: 'order-1' } },
        },
      ]),
    );
    await expect(
      completed.store.acquire('checkout-key', 'owner-2', 'fingerprint', 30_000),
    ).resolves.toEqual({
      state: 'completed',
      fingerprint: 'fingerprint',
      response: { statusCode: 201, body: { id: 'order-1' } },
    });
  });

  it('completes, releases and extends only the owned unexpired key', async () => {
    const mocks = makeStore();
    const update = mutationChain([{ keyHash: 'hash' }]);
    const remove = mutationChain([{ keyHash: 'hash' }]);
    mocks.db.update.mockReturnValue(update);
    mocks.db.delete.mockReturnValue(remove);

    await expect(
      mocks.store.complete(
        'checkout-key',
        'owner-1',
        {
          statusCode: 201,
          body: { id: 'order-1' },
        },
        60_000,
      ),
    ).resolves.toBe(true);
    await expect(
      mocks.store.extend('checkout-key', 'owner-1', 30_000),
    ).resolves.toBe(true);
    await expect(mocks.store.release('checkout-key', 'owner-1')).resolves.toBe(
      true,
    );

    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: null,
        response: { statusCode: 201, body: { id: 'order-1' } },
        expiresAt: expect.any(Number),
      }),
    );
    expect(update.where).toHaveBeenCalledTimes(2);
    expect(remove.where).toHaveBeenCalledTimes(1);
  });

  it('returns false when an ownership mutation does not update a row', async () => {
    const mocks = makeStore();
    mocks.db.update.mockReturnValue(mutationChain([]));
    mocks.db.delete.mockReturnValue(mutationChain([]));

    await expect(
      mocks.store.complete(
        'checkout-key',
        'wrong-owner',
        {
          statusCode: 200,
          body: {},
        },
        60_000,
      ),
    ).resolves.toBe(false);
    await expect(
      mocks.store.extend('checkout-key', 'wrong-owner', 30_000),
    ).resolves.toBe(false);
    await expect(
      mocks.store.release('checkout-key', 'wrong-owner'),
    ).resolves.toBe(false);
  });

  it('returns the completed response on a repeated request after completion', async () => {
    const mocks = makeStore();
    mocks.db.insert
      .mockReturnValueOnce(mutationChain([{ keyHash: 'hash' }]))
      .mockReturnValueOnce(mutationChain([]));
    mocks.db.select.mockReturnValue(
      selectChain([
        {
          expiresAt: Date.now() + 60_000,
          fingerprint: 'same-request',
          response: { statusCode: 201, body: { id: 'order-1' } },
        },
      ]),
    );
    mocks.db.update.mockReturnValue(mutationChain([{ keyHash: 'hash' }]));

    await expect(
      mocks.store.acquire('checkout-key', 'owner-1', 'same-request', 30_000),
    ).resolves.toEqual({ state: 'acquired' });
    await expect(
      mocks.store.complete(
        'checkout-key',
        'owner-1',
        {
          statusCode: 201,
          body: { id: 'order-1' },
        },
        60_000,
      ),
    ).resolves.toBe(true);
    await expect(
      mocks.store.acquire('checkout-key', 'owner-2', 'same-request', 30_000),
    ).resolves.toEqual({
      state: 'completed',
      fingerprint: 'same-request',
      response: { statusCode: 201, body: { id: 'order-1' } },
    });
    expect(mocks.db.insert).toHaveBeenCalledTimes(2);
  });
});
