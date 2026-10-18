
import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import { MeController } from './contexts/me/me.controller';
import { AdminPolicy, UserPolicy } from '@shared/polices';
import { ListUsersController } from './contexts/list/list.controller';
import { ListUsersService } from './contexts/list/list.service';

@Module({
    controllers: [
        MeController,
        ListUsersController
    ],
    providers: [
        UserPolicy,
        AdminPolicy,
        UsersRepository,
        ListUsersService
    ],
})
export class UsersModule { }
