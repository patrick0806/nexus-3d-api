import { UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SignInService } from './signIn.service';

describe('SignInService', () => {
  it('signs in an active user and rehashes an outdated password', async () => {
    const user = { id: 'user-1', password: 'old-hash', isActive: true };
    const usersRepository = {
      findByEmail: vi.fn().mockResolvedValue(user),
      updatePasswordHash: vi.fn(),
    };
    const passwordHasher = {
      verify: vi.fn().mockResolvedValue(true),
      needsRehash: vi.fn().mockReturnValue(true),
      hash: vi.fn().mockResolvedValue('new-hash'),
    };
    const service = new SignInService(
      usersRepository as never,
      passwordHasher as never,
    );
    await expect(service.execute('test@example.com', 'password')).resolves.toBe(
      user,
    );
    expect(usersRepository.updatePasswordHash).toHaveBeenCalledWith(
      'user-1',
      'new-hash',
    );
  });

  it('rejects invalid credentials and inactive users', async () => {
    const usersRepository = {
      findByEmail: vi
        .fn()
        .mockResolvedValue({ password: 'hash', isActive: false }),
    };
    const passwordHasher = {
      verify: vi.fn().mockResolvedValue(true),
      needsRehash: vi.fn(),
    };
    const service = new SignInService(
      usersRepository as never,
      passwordHasher as never,
    );
    await expect(
      service.execute('test@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts a current password hash without rehashing', async () => {
    const user = { id: 'user-1', password: 'hash', isActive: true };
    const usersRepository = {
      findByEmail: vi.fn().mockResolvedValue(user),
      updatePasswordHash: vi.fn(),
    };
    const passwordHasher = {
      verify: vi.fn().mockResolvedValue(true),
      needsRehash: vi.fn().mockReturnValue(false),
    };
    await expect(
      new SignInService(
        usersRepository as never,
        passwordHasher as never,
      ).execute('test@example.com', 'password'),
    ).resolves.toBe(user);
    expect(usersRepository.updatePasswordHash).not.toHaveBeenCalled();
  });

  it('rejects when the user does not exist', async () => {
    const service = new SignInService(
      { findByEmail: vi.fn().mockResolvedValue(undefined) } as never,
      { verify: vi.fn().mockResolvedValue(false) } as never,
    );
    await expect(
      service.execute('missing@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
