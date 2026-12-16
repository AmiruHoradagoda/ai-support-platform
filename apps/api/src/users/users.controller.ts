import { Controller, Get, UseGuards } from '@nestjs/common';

import { ActiveUserGuard } from '../auth/guards/active-user.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

import { ROLES } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';

@Controller('users')
export class UsersController {
  @Get('me')
  @UseGuards(ActiveUserGuard, RolesGuard) //need to be in this order
  @Roles(ROLES.CUSTOMER, ROLES.AGENT, ROLES.ADMIN)
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
