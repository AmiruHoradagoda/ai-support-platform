import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ApplicationAuth } from '../auth/auth.config';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  getMe(@Session() session: UserSession<ApplicationAuth>) {
    return this.users.getActiveProfile(session.user.id);
  }
}
