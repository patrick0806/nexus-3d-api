import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRole, type User } from '@config/database/schema';
import { UsersRepository } from '@shared/repository';
import { PasswordResetService } from '@nestjs/authentication';
import type { CreateAdminDto } from './create.schema';

@Injectable()
export class CreateAdminService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  async execute({
    name,
    email,
  }: CreateAdminDto): Promise<Omit<User, 'password'>> {
    const normalizedEmail = email.trim().toLowerCase();
    if (await this.usersRepository.findByEmail(normalizedEmail)) {
      throw new ConflictException('Email already registered');
    }

    const temporaryPassword = randomBytes(32).toString('base64url');
    const admin = await this.usersRepository.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await this.passwordHasher.hash(temporaryPassword),
      emailVerified: false,
      isActive: true,
      role: UserRole.ADMIN,
    });

    this.passwordResetService.request(admin.email);

    const { password: _password, ...safeAdmin } = admin;
    return safeAdmin;
  }
}
