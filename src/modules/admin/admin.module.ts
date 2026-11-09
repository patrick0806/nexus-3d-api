import { Module } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import { ListAdminsController } from './contexts/list/list.controller';
import { ListAdminsService } from './contexts/list/list.service';
import { CreateAdminController } from './contexts/create/create.controller';
import { CreateAdminService } from './contexts/create/create.service';
import { ResetAdminMfaController } from './contexts/resetMfa/reset-mfa.controller';
import { ResetAdminMfaService } from './contexts/resetMfa/reset-mfa.service';
import { DeactivateAdminController } from './contexts/deactivate/deactivate.controller';
import { DeactivateAdminService } from './contexts/deactivate/deactivate.service';
import { DeleteAdminController } from './contexts/delete/delete.controller';
import { DeleteAdminService } from './contexts/delete/delete.service';

@Module({
  controllers: [
    ListAdminsController,
    CreateAdminController,
    ResetAdminMfaController,
    DeactivateAdminController,
    DeleteAdminController,
  ],
  providers: [
    UsersRepository,
    ListAdminsService,
    CreateAdminService,
    ResetAdminMfaService,
    DeactivateAdminService,
    DeleteAdminService,
  ],
})
export class AdminModule {}
