import { Policy } from '@nestjs/authorization';
import { UserRole } from '@config/database/schema';

interface AuthenticatedUser {
  role: UserRole;
  mfa?: 'pending' | 'verified';
}

@Policy()
export class AdminPolicy {
  manage(user: AuthenticatedUser | null): boolean {
    return user?.role === UserRole.ADMIN && user.mfa === 'verified';
  }

  enroll(user: AuthenticatedUser | null): boolean {
    return user?.role === UserRole.ADMIN;
  }
}
