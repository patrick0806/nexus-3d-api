import { User, users } from "@config/database/schema";
import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { NodePgDatabase } from "drizzle-orm/node-postgres";

@Injectable()
export class UserRepository {
    constructor(
        @InjectDrizzle()
        private readonly db: NodePgDatabase
    ) { }

    async findAll(): Promise<User[]> {
        return this.db.select().from(users);
    }
}