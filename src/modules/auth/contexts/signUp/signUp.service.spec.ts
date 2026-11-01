import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SignUpService } from './signUp.service';

describe('SignUpService', () => {
  it('registers a user with a hashed password', async () => {
    const usersRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'user-1' }),
    };
    const passwordHasher = {
      hash: vi.fn().mockResolvedValue('hashed-password'),
    };
    const service = new SignUpService(
      usersRepository as never,
      passwordHasher as never,
    );

    await service.execute('Test User', 'TEST@example.com', 'password');
    expect(passwordHasher.hash).toHaveBeenCalledWith('password');
    expect(usersRepository.create).toHaveBeenCalledWith({
      name: 'Test User',
      email: 'TEST@example.com',
      password: 'hashed-password',
    });
  });

  it('rejects an already registered email', async () => {
    const usersRepository = {
      findByEmail: vi.fn().mockResolvedValue({ id: 'user-1' }),
      create: vi.fn(),
    };
    const service = new SignUpService(
      usersRepository as never,
      { hash: vi.fn() } as never,
    );
    await expect(
      service.execute('Test User', 'test@example.com', 'password'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersRepository.create).not.toHaveBeenCalled();
  });
});
