import { PasswordHasher } from "@nestjs/authentication";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UsersRepository } from "@shared/repository";

@Injectable()
export class SignInService {
    constructor(
        private readonly usersRepository: UsersRepository,
        private readonly passwordHasher: PasswordHasher,
    ) { }

    async execute(email: string, password: string) {
        const user = await this.usersRepository.findByEmail(email);

        const valid = await this.passwordHasher.verify(password, user?.password);

        if (!user || !valid || !user.isActive) {
            throw new UnauthorizedException('Invalid credentials');
        }

        if (this.passwordHasher.needsRehash(user.password)) {
            await this.usersRepository.updatePasswordHash(user.id, await this.passwordHasher.hash(password));
        }
        return user;
    }
}