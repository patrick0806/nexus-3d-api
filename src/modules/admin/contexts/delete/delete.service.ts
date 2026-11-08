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
export class DeleteAdminService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly signInService: SignInService,
  ) {}

  async execute(adminId: string, actorId: string) {
    if (adminId === actorId) {
      throw new BadRequestException('You cannot delete your own account');
    }

    const admin = await this.usersRepository.findById(adminId);
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new NotFoundException('Administrator not found');
    }
    if (
      (await this.usersRepository.countActiveAdmins()) <= 1 &&
      admin.isActive
    ) {
      throw new ConflictException(
        'At least one active administrator is required',
      );
    }

    await this.signInService.signOutEverywhere(admin.id);
    try {
      await this.usersRepository.delete(admin.id);
    } catch (error) {
      if ((error as { code?: string })?.code === '23503') {
        throw new ConflictException(
          'Administrator cannot be deleted because it has related records',
        );
      }
      throw error;
    }
    return { id: admin.id, deleted: true };
  }
}
