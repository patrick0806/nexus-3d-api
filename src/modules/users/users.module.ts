
import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import { MeController } from './contexts/me/me.controller';
import { AdminPolicy, UserPolicy } from '@shared/polices';
import { ListUsersController } from './contexts/list/list.controller';
import { ListUsersService } from './contexts/list/list.service';
import { UpdateUserController } from './contexts/update/update.controller';
import { UpdateUserService } from './contexts/update/update.service';

@Module({
    controllers: [
        MeController,
        ListUsersController,
        UpdateUserController,
    ],
    providers: [
        UserPolicy,
        AdminPolicy,
        UsersRepository,
        ListUsersService,
        UpdateUserService,
    ],
})
export class UsersModule { }
