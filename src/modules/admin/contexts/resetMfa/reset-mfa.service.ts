import { Injectable, NotFoundException } from '@nestjs/common';
import { MfaService, SignInService } from '@nestjs/authentication';
import { UserRole } from '@config/database/schema';
import { UsersRepository } from '@shared/repository';

@Injectable()
export class ResetAdminMfaService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mfaService: MfaService,
    private readonly signInService: SignInService,
  ) {}

  async execute(adminId: string) {
    const admin = await this.usersRepository.findById(adminId);
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new NotFoundException('Administrator not found');
    }

    await this.mfaService.disable(admin.id);
    await this.signInService.signOutEverywhere(admin.id);
    return { id: admin.id, mfaReset: true };
  }
}
