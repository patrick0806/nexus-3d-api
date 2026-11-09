import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';
import { UserRole } from '@config/database/schema';
import { UsersRepository } from '@shared/repository';

@Injectable()
export class DeactivateAdminService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly signInService: SignInService,
  ) {}

  async execute(adminId: string, actorId: string) {
    if (adminId === actorId) {
      throw new BadRequestException('You cannot deactivate your own account');
    }

    const admin = await this.usersRepository.findById(adminId);
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new NotFoundException('Administrator not found');
    }
    if (!admin.isActive) {
      return { id: admin.id, isActive: false };
    }
    if ((await this.usersRepository.countActiveAdmins()) <= 1) {
      throw new ConflictException(
        'At least one active administrator is required',
      );
    }

    const updated = await this.usersRepository.update(admin.id, {
      isActive: false,
    });
    await this.signInService.signOutEverywhere(admin.id);
    return { id: updated.id, isActive: updated.isActive };
  }
}
