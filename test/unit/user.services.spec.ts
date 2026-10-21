import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateUserService } from '@modules/users/contexts/update/update.service';

const user = {
    id: 'user-1',
    name: 'Patrick Nicezi',
    email: 'patrick@example.com',
    emailVerified: true,
    cpf: null,
    birthdate: null,
    phoneNumber: null,
    password: 'hashed-password',
    asaasCustomerId: null,
    isActive: true,
    role: 'USER',
    createdAt: new Date(),
    updatedAt: new Date(),
};

describe('UpdateUserService', () => {
    it('updates only the fields sent for the authenticated user', async () => {
        const repository = {
            findById: vi.fn().mockResolvedValue(user),
            findByEmail: vi.fn(),
            update: vi.fn().mockResolvedValue({ ...user, name: 'Patrick Updated' }),
        };
        const service = new UpdateUserService(repository as never);

        const result = await service.execute('user-1', { name: 'Patrick Updated' });

        expect(repository.update).toHaveBeenCalledWith('user-1', { name: 'Patrick Updated' });
        expect(result).not.toHaveProperty('password');
    });

    it('does not allow changing the password through this route', async () => {
        const repository = {
            findById: vi.fn().mockResolvedValue(user),
            findByEmail: vi.fn(),
            update: vi.fn().mockResolvedValue(user),
        };
        const service = new UpdateUserService(repository as never);

        await service.execute('user-1', { name: 'Patrick Updated' });

        expect(repository.update.mock.calls[0][1]).not.toHaveProperty('password');
    });

    it('rejects an e-mail already used by another user', async () => {
        const repository = {
            findById: vi.fn().mockResolvedValue(user),
            findByEmail: vi.fn().mockResolvedValue({ ...user, id: 'user-2' }),
            update: vi.fn(),
        };
        const service = new UpdateUserService(repository as never);

        await expect(service.execute('user-1', { email: 'nayara@example.com' }))
            .rejects.toBeInstanceOf(ConflictException);
        expect(repository.update).not.toHaveBeenCalled();
    });

    it('rejects updates for a missing authenticated user', async () => {
        const repository = { findById: vi.fn().mockResolvedValue(null) };
        const service = new UpdateUserService(repository as never);

        await expect(service.execute('missing', { name: 'Someone' }))
            .rejects.toBeInstanceOf(NotFoundException);
    });
});
