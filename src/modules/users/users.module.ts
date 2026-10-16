
import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';

@Module({
    providers: [UsersRepository],
})
export class UsersModule { }
