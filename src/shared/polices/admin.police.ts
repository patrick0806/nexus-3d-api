
import { Policy } from '@nestjs/authorization';
import { UserRole } from '@config/database/schema';

interface AuthenticatedUser {
    role: UserRole;
}

@Policy()
export class AdminPolicy {
    manage(user: AuthenticatedUser | null): boolean {
        return user?.role === UserRole.ADMIN;
    }
}
