import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SignInService } from '@modules/auth/contexts/signIn/signIn.service';
import { SignUpService } from '@modules/auth/contexts/signUp/signUp.service';

describe('Auth services', () => {
    it('registers a user with a hashed password', async () => {
        const usersRepository = {
            findByEmail: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({ id: 'user-1', email: 'test@example.com' }),
        };
        const passwordHasher = {
            hash: vi.fn().mockResolvedValue('hashed-password'),
        };
        const service = new SignUpService(usersRepository as never, passwordHasher as never);

        await service.execute('Test User', 'TEST@example.com', 'password');

        expect(usersRepository.findByEmail).toHaveBeenCalledWith('TEST@example.com');
        expect(passwordHasher.hash).toHaveBeenCalledWith('password');
        expect(usersRepository.create).toHaveBeenCalledWith({
            name: 'Test User',
            email: 'TEST@example.com',
            password: 'hashed-password',
        });
    });

    it('rejects registration when the e-mail is already registered', async () => {
        const usersRepository = {
            findByEmail: vi.fn().mockResolvedValue({ id: 'user-1' }),
            create: vi.fn(),
        };
        const service = new SignUpService(usersRepository as never, { hash: vi.fn() } as never);

        await expect(service.execute('Test User', 'test@example.com', 'password'))
            .rejects.toBeInstanceOf(ConflictException);
        expect(usersRepository.create).not.toHaveBeenCalled();
    });

    it('signs in an active user and rehashes an outdated password', async () => {
        const user = { id: 'user-1', password: 'old-hash', isActive: true };
        const usersRepository = {
            findByEmail: vi.fn().mockResolvedValue(user),
            updatePasswordHash: vi.fn().mockResolvedValue(undefined),
        };
        const passwordHasher = {
            verify: vi.fn().mockResolvedValue(true),
            needsRehash: vi.fn().mockReturnValue(true),
            hash: vi.fn().mockResolvedValue('new-hash'),
        };
        const service = new SignInService(usersRepository as never, passwordHasher as never);

        await expect(service.execute('test@example.com', 'password')).resolves.toBe(user);
        expect(usersRepository.updatePasswordHash).toHaveBeenCalledWith('user-1', 'new-hash');
    });

    it('rejects invalid credentials and inactive users', async () => {
        const usersRepository = {
            findByEmail: vi.fn().mockResolvedValue({ password: 'hash', isActive: false }),
        };
        const passwordHasher = {
            verify: vi.fn().mockResolvedValue(true),
            needsRehash: vi.fn(),
        };
        const service = new SignInService(usersRepository as never, passwordHasher as never);

        await expect(service.execute('test@example.com', 'password'))
            .rejects.toBeInstanceOf(UnauthorizedException);
    });
});
