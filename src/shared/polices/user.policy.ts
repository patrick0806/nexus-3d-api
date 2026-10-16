
import { Policy } from '@nestjs/authorization';
import { UserRole } from '@config/database/schema';

interface AuthenticatedUser {
    role: UserRole;
}

@Policy()
export class UserPolicy {
    manage(user: AuthenticatedUser | null): boolean {
        return user?.role === UserRole.USER || user?.role === UserRole.ADMIN;
    }
}
