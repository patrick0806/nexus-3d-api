import { describe, expect, it, vi } from 'vitest';
import { DrizzleAuthenticationStore } from './authentication.store';

function selectResult<T>(result: T) {
  const query = {
    from: vi.fn(),
    where: vi.fn().mockResolvedValue(result),
    limit: vi.fn(),
  };
  query.from.mockReturnValue(query);
  query.limit.mockResolvedValue(result);
  return query;
}

function selectLimited<T>(result: T) {
  const query = {
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  query.where.mockReturnValue(query);
  return query;
}

function mutation<T>(result: T) {
  const query = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
    onConflictDoUpdate: vi.fn(),
  };
  query.values.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.onConflictDoUpdate.mockReturnValue(query);
  return query;
}

function makeStore() {
  const storage = { registerSource: vi.fn() };
  const db = {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
    $count: vi.fn(),
  };
  return {
    store: new DrizzleAuthenticationStore(db as never, storage as never),
    db,
    storage,
  };
}

const session = {
  id: 'session-1',
  userId: 'user-1',
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 10_000),
  lastActiveAt: new Date(),
  mfa: null,
  metadata: null,
};

describe('DrizzleAuthenticationStore', () => {
  it('registers all authentication sources and manages sessions', async () => {
    const mocks = makeStore();
    expect(mocks.storage.registerSource).toHaveBeenCalledWith(
      expect.objectContaining({
        sessions: mocks.store,
        refreshTokens: mocks.store,
        mfa: mocks.store,
      }),
    );
    mocks.db.select
      .mockReturnValueOnce(selectResult([session]))
      .mockReturnValueOnce(selectResult([session]));
    await expect(mocks.store.getSession('session-1')).resolves.toEqual(
      expect.objectContaining({ id: 'session-1', userId: 'user-1' }),
    );
    await expect(mocks.store.listUserSessions('user-1')).resolves.toEqual([
      expect.objectContaining({ id: 'session-1' }),
    ]);
    const insert = mutation([]);
    const remove = mutation([]);
    const update = mutation([]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.delete.mockReturnValue(remove);
    mocks.db.update.mockReturnValue(update);
    await mocks.store.createSession(session as never);
    await mocks.store.touchSession('session-1', new Date());
    await expect(mocks.store.deleteSession('session-1')).resolves.toBe(false);
    await mocks.store.deleteUserSessions('user-1');
    expect(insert.values).toHaveBeenCalledWith(session);
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({ lastActiveAt: expect.any(Date) }),
    );
  });

  it('manages refresh tokens and revocation state', async () => {
    const mocks = makeStore();
    const token = {
      id: 'refresh-1',
      familyId: 'family-1',
      userId: 'user-1',
      revoked: false,
      claims: null,
    };
    mocks.db.select
      .mockReturnValueOnce(selectResult([token]))
      .mockReturnValueOnce(selectLimited([{ id: 'revoked' }]));
    await expect(mocks.store.getRefreshToken('refresh-1')).resolves.toEqual(
      expect.objectContaining({ id: 'refresh-1', familyId: 'family-1' }),
    );
    await expect(
      mocks.store.isRefreshTokenFamilyRevoked('family-1'),
    ).resolves.toBe(true);
    const insert = mutation([]);
    const update = mutation([{ id: 'refresh-1' }]);
    const remove = mutation([]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.update.mockReturnValue(update);
    mocks.db.delete.mockReturnValue(remove);
    await mocks.store.saveRefreshToken(token as never);
    await expect(
      mocks.store.markRefreshTokenUsed('refresh-1', new Date()),
    ).resolves.toBe(true);
    await mocks.store.revokeRefreshTokenFamily('family-1');
    await mocks.store.revokeUserRefreshTokens('user-1');
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({ revoked: true }),
    );
  });

  it('manages TOTP authenticators and recovery codes atomically', async () => {
    const mocks = makeStore();
    mocks.db.select.mockReturnValue(
      selectResult([
        {
          userId: 'user-1',
          secret: 'secret',
          confirmed: true,
          pendingSecret: null,
          lastUsedStep: 4,
        },
      ]),
    );
    await expect(mocks.store.getTotp('user-1')).resolves.toEqual({
      secret: 'secret',
      confirmed: true,
      lastUsedStep: 4,
    });
    const insert = mutation([]);
    const update = mutation([{ userId: 'user-1' }]);
    const remove = mutation([{ userId: 'user-1' }]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.update.mockReturnValue(update);
    mocks.db.delete.mockReturnValue(remove);
    await mocks.store.saveTotp('user-1', {
      secret: 'secret',
      confirmed: true,
      lastUsedStep: 5,
    } as never);
    await expect(mocks.store.claimTotpStep('user-1', 6)).resolves.toBe(true);
    await mocks.store.saveTotp('user-1', null);
    const tx = {
      delete: vi.fn().mockReturnValue(mutation([])),
      insert: vi.fn().mockReturnValue(mutation([])),
    };
    mocks.db.transaction.mockImplementation(
      async (callback: (executor: unknown) => Promise<void>) => callback(tx),
    );
    await mocks.store.saveRecoveryCodes('user-1', ['a', 'a', 'b']);
    await expect(mocks.store.consumeRecoveryCode('user-1', 'a')).resolves.toBe(
      true,
    );
    mocks.db.$count.mockResolvedValue(2);
    await expect(mocks.store.countRecoveryCodes('user-1')).resolves.toBe(2);
  });

  it('records and clears MFA failures', async () => {
    const mocks = makeStore();
    const insert = mutation([]);
    const remove = mutation([]);
    mocks.db.insert.mockReturnValue(insert);
    mocks.db.delete.mockReturnValue(remove);
    mocks.db.$count.mockResolvedValue(3);
    await expect(
      mocks.store.recordMfaFailure('user-1', 60_000, 1_700_000_000_000),
    ).resolves.toBe(3);
    await expect(
      mocks.store.countMfaFailures('user-1', 60_000, 1_700_000_000_000),
    ).resolves.toBe(3);
    await mocks.store.clearMfaFailures('user-1');
    expect(insert.values).toHaveBeenCalledWith({
      userId: 'user-1',
      failedAt: new Date(1_700_000_000_000),
    });
  });

  it('consumes magic links, OIDC states and email tokens without null fields', async () => {
    const mocks = makeStore();
    const remove = mutation([
      { id: 'magic-1', email: 'user@example.com', redirectTo: null },
    ]);
    mocks.db.delete
      .mockReturnValueOnce(remove)
      .mockReturnValueOnce(
        mutation([
          {
            state: 'state-1',
            provider: 'google',
            codeVerifier: 'verifier',
            linkUserId: 'user-1',
            linkSessionId: 'session-1',
            nonce: null,
          },
        ]),
      );
    await expect(mocks.store.consumeMagicLink('magic-1')).resolves.toEqual({
      id: 'magic-1',
      email: 'user@example.com',
    });
    await expect(mocks.store.consumeOidcState('state-1')).resolves.toEqual(
      expect.objectContaining({
        state: 'state-1',
        link: { userId: 'user-1', sessionId: 'session-1' },
      }),
    );
    mocks.db.delete.mockReturnValue(
      mutation([
        { id: 'email-1', purpose: 'email-verification', fingerprint: null },
      ]),
    );
    await expect(
      mocks.store.consumeEmailToken('email-1', 'email-verification' as never),
    ).resolves.toEqual({ id: 'email-1', purpose: 'email-verification' });
    await mocks.store.deleteUserEmailTokens(
      'user-1',
      'email-verification' as never,
    );
  });
});
