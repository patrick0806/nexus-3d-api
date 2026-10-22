import { Injectable } from "@nestjs/common";
import { UsersRepository } from "@shared/repository";

@Injectable()
export class FindByIdService {
    constructor(
        private repository: UsersRepository
    ) { }

    async execute(id: string) {
        const user = await this.repository.findById(id);
        delete user.password;
        return user;
    }
}