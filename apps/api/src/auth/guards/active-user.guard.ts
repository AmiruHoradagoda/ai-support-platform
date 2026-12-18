import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { UsersService } from '../../users/users.service';
import type { AuthenticatedRequest } from '../types/authenticated-request';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../types/role';
@Injectable()
export class ActiveUserGuard implements CanActivate {
  constructor(
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (context.getType() === 'ws') {
      return true;
    }
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      targets,
    );
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(
      ROLES_KEY,
      targets,
    );
    if (isPublic) {
      if (requiredRoles !== undefined) {
        throw new ForbiddenException('Conflicting authorization policy');
      }

      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const userId = request.session?.user?.id;

    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }

    request.currentUser = await this.usersService.getActiveProfile(userId);

    return true;
  }
}
