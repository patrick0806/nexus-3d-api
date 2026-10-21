import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '@config/database/schema';
import { UsersRepository } from '@shared/repository';
import type { AuthUser } from '@modules/auth/auth-types';
import type { UpdateUserDTO } from './update.schema';

@Injectable()
export class UpdateUserService {
    constructor(private readonly usersRepository: UsersRepository) { }

    async execute(userId: string, data: UpdateUserDTO): Promise<AuthUser> {
        const currentUser = await this.usersRepository.findById(userId);
        if (!currentUser) {
            throw new NotFoundException(`User with id: ${userId} not found`);
        }

        if (data.email && data.email !== currentUser.email) {
            const userWithEmail = await this.usersRepository.findByEmail(data.email);
            if (userWithEmail && userWithEmail.id !== userId) {
                throw new ConflictException('Email already registered');
            }
        }

        const updateData: Partial<User> = { ...data };
        if (data.email !== undefined && data.email !== currentUser.email) {
            updateData.emailVerified = false;
        }

        const updatedUser = await this.usersRepository.update(userId, updateData);
        const { password: _password, ...safeUser } = updatedUser;
        return safeUser;
    }
}
