
import {
    type CanActivate,
    type ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@config/database/schema';
import { ROLES_KEY } from '@shared/decorators/roles.decorator';

interface AuthenticatedRequest {
    user?: {
        role: UserRole;
    };
}

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const roles = this.reflector.getAllAndOverride<UserRole[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (!roles?.length) {
            return true;
        }

        const request =
            context.switchToHttp().getRequest<AuthenticatedRequest>();
        console.log("## Vim no guard e o usuario é ", request.user)
        if (!request.user || !roles.includes(request.user.role)) {
            throw new ForbiddenException('Forbidden access');
        }

        return true;
    }
}
