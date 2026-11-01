import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateUserService } from './update.service';

const user = {
  id: 'user-1',
  name: 'Patrick Nicezi',
  email: 'patrick@example.com',
  password: 'hashed-password',
  emailVerified: true,
  isActive: true,
  role: 'USER',
};

describe('UpdateUserService', () => {
  it('updates only sent fields and never returns the password', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(user),
      findByEmail: vi.fn(),
      update: vi.fn().mockResolvedValue({ ...user, name: 'Updated' }),
    };
    const service = new UpdateUserService(repository as never);
    const result = await service.execute('user-1', { name: 'Updated' });
    expect(repository.update).toHaveBeenCalledWith('user-1', {
      name: 'Updated',
    });
    expect(result).not.toHaveProperty('password');
  });

  it('resets email verification when changing email', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(user),
      findByEmail: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(user),
    };
    const service = new UpdateUserService(repository as never);
    await service.execute('user-1', { email: 'new@example.com' });
    expect(repository.update).toHaveBeenCalledWith('user-1', {
      email: 'new@example.com',
      emailVerified: false,
    });
  });

  it('rejects duplicate email and missing users', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(user),
      findByEmail: vi.fn().mockResolvedValue({ ...user, id: 'user-2' }),
      update: vi.fn(),
    };
    const service = new UpdateUserService(repository as never);
    await expect(
      service.execute('user-1', { email: 'other@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
    repository.findById.mockResolvedValue(null);
    await expect(
      service.execute('missing', { name: 'Someone' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
