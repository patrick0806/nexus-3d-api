import { describe, expect, it, vi } from 'vitest';
import { SessionAuth } from './sessionProvider.service';

describe('SessionAuth', () => {
  it('registers itself and resolves the session user', async () => {
    const registry = { registerProvider: vi.fn() };
    const user = { id: 'user-1', email: 'user@example.com' };
    const usersRepository = { findById: vi.fn().mockResolvedValue(user) };
    const provider = new SessionAuth(
      usersRepository as never,
      registry as never,
    );
    expect(registry.registerProvider).toHaveBeenCalledWith(provider);
    await expect(
      provider.validate({ userId: 'user-1' } as never),
    ).resolves.toBe(user);
    expect(usersRepository.findById).toHaveBeenCalledWith('user-1');
  });
});
