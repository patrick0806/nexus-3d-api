import type { User } from "@config/database/schema";
import { PasswordHasher } from "@nestjs/authentication";
import { ConflictException, Injectable } from "@nestjs/common";
import { UsersRepository } from "@shared/repository";

@Injectable()
export class SignUpService {
    constructor(
        private readonly usersRepository: UsersRepository,
        private readonly passwordHasher: PasswordHasher,
    ) { }

    async execute(name: string, email: string, password: string): Promise<User> {
        if (await this.usersRepository.findByEmail(email)) {
            throw new ConflictException('Email already registered');
        }

        return this.usersRepository.create({ name, email, password: await this.passwordHasher.hash(password) });
    }
}