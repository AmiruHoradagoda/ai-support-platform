import { WebSocketGateway } from '@nestjs/websockets';
import type { IncomingMessage } from 'node:http';

const allowedOrigin = 'http://localhost:3000';
import { Logger } from '@nestjs/common';

import {
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';

import type { Socket, Namespace } from 'socket.io';
@WebSocketGateway({
  namespace: '/support',

  cors: {
    origin: allowedOrigin,
    credentials: true,
  },

  allowRequest: (
    request: IncomingMessage,
    callback: (error: string | null, allowed: boolean) => void,
  ) => {
    callback(null, request.headers.origin === allowedOrigin);
  },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(RealtimeGateway.name);

  afterInit(namespace: Namespace) {
    this.logger.log(`Gateway initialized: ${namespace.name}`);
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);

    client.emit('support.ready', {
      socketId: client.id, //not a user id
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }
}
