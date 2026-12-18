import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { fromNodeHeaders } from 'better-auth/node';
import type { Socket } from 'socket.io';

import type { ApplicationAuth } from './auth.config';
import { UsersService } from '../users/users.service';

@Injectable()
export class RealtimeAuthService {
  constructor(
    private readonly authService: AuthService<ApplicationAuth>,
    private readonly usersService: UsersService,
  ) {}

  async authenticate(client: Socket) {
    const session = await this.authService.api.getSession({
      headers: fromNodeHeaders(client.handshake.headers),
    });

    if (!session) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.usersService.getActiveProfile(session.user.id);
  }
}
