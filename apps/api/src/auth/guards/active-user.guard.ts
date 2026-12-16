import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { UsersService } from '../../users/users.service';
import type { AuthenticatedRequest } from '../types/authenticated-request';

@Injectable()
export class ActiveUserGuard implements CanActivate {
  constructor(private readonly usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const userId = request.session?.user?.id;

    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }

    request.currentUser = await this.usersService.getActiveProfile(userId);

    return true;
  }
}
