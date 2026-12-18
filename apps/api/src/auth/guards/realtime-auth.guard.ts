import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

import { RealtimeAuthService } from '../realtime-auth.service';

@Injectable()
export class RealtimeAuthGuard implements CanActivate {
  constructor(private readonly realtimeAuth: RealtimeAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket>();

    try {
      const user = await this.realtimeAuth.authenticate(client);

      client.data = { user };

      return true;
    } catch {
      client.disconnect();

      throw new WsException('Authentication required');
    }
  }
}
