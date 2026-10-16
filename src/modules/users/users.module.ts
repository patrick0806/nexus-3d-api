
import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import { MeController } from './contexts/me/me.controller';
import { UserPolicy } from '@shared/polices';

@Module({
    controllers: [MeController],
    providers: [
        UserPolicy,
        UsersRepository
    ],
})
export class UsersModule { }
