
import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import { MeController } from './contexts/me/me.controller';

@Module({
    controllers: [MeController],
    providers: [UsersRepository],
})
export class UsersModule { }
