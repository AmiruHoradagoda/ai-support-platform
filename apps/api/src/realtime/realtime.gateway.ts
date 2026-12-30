import type { IncomingMessage } from 'node:http';
import { Logger, ParseUUIDPipe, UseFilters, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { RealtimeAuthService } from '../auth/realtime-auth.service';
import { RealtimeAuthGuard } from '../auth/guards/realtime-auth.guard';
import { SafeExceptionFilter } from '../safe-exception.filter';
import { RealtimeTicketAccessService } from './realtime-ticket-access.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { OnEvent } from '@nestjs/event-emitter';
import type { MessageCreatedEvent } from '../messages/events/message-created.event';
import type { TicketStatusChangedEvent } from '../tickets/events/ticket-status-changed.event';
import { requiredOrigin } from '../auth/auth.config';

function isAllowedFrontendOrigin(origin: string | undefined): boolean {
  try {
    const allowedOrigin = requiredOrigin(process.env, 'FRONTEND_URL');

    return origin === allowedOrigin;
  } catch {
    return false;
  }
}
@WebSocketGateway({
  namespace: '/support',

  cors: {
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allowed?: boolean) => void,
    ) => {
      callback(null, isAllowedFrontendOrigin(origin));
    },

    credentials: true,
  },

  allowRequest: (
    request: IncomingMessage,
    callback: (error: string | null, allowed: boolean) => void,
  ) => {
    callback(null, isAllowedFrontendOrigin(request.headers.origin));
  },
})
@UseGuards(RealtimeAuthGuard)
@UseFilters(SafeExceptionFilter)
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private namespace!: Namespace;
  constructor(
    private readonly realtimeAuth: RealtimeAuthService,
    private readonly realtimeTicketAccess: RealtimeTicketAccessService,
  ) {}
  afterInit(namespace: Namespace) {
    // Authenticate before accepting the namespace connection.
    namespace.use((client, next) => {
      void this.realtimeAuth
        .authenticate(client)
        .then((user) => {
          // Store the authenticated user for event guards and handlers.
          client.data = { user };

          next();
        })
        .catch(() => {
          next(new Error('Authentication required'));
        });
    });

    this.logger.log(`Gateway initialized: ${namespace.name}`);
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);

    client.emit('support.ready', {
      socketId: client.id,
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }
  @OnEvent('ticket.status.changed', {
    suppressErrors: false,
  })
  async handleTicketStatusChanged(event: TicketStatusChangedEvent) {
    await this.publishToTicket(event.ticketId, 'ticket.status.changed', event);
  }
  @OnEvent('message.created', {
    suppressErrors: false,
  })
  async handleMessageCreated(message: MessageCreatedEvent) {
    await this.publishToTicket(message.ticketId, 'message.created', message);
  }
  // Acknowledge a ping from an authenticated client.
  @SubscribeMessage('support.ping')
  handlePing() {
    return {
      status: 'pong',
    };
  }
  @SubscribeMessage('ticket.join')
  async joinTicket(
    @ConnectedSocket() client: Socket,
    @MessageBody(
      'ticketId',
      new ParseUUIDPipe({
        exceptionFactory: () => new WsException('Invalid ticket ID'),
      }),
    )
    ticketId: string,
  ) {
    const { user } = client.data as {
      user?: AuthenticatedUser;
    };

    if (!user) {
      throw new WsException('Authentication required');
    }

    const allowed = await this.realtimeTicketAccess.canReadTicket(
      ticketId,
      user,
    );

    if (!allowed) {
      throw new WsException('Ticket not found');
    }

    await client.join(this.realtimeTicketAccess.roomName(ticketId));

    return {
      status: 'joined',
      ticketId,
    };
  }
  @SubscribeMessage('ticket.leave')
  async leaveTicket(
    @ConnectedSocket() client: Socket,
    @MessageBody(
      'ticketId',
      new ParseUUIDPipe({
        exceptionFactory: () => new WsException('Invalid ticket ID'),
      }),
    )
    ticketId: string,
  ) {
    await client.leave(this.realtimeTicketAccess.roomName(ticketId));

    return {
      status: 'left',
      ticketId,
    };
  }
  private async publishToTicket(
    ticketId: string,
    eventName: string,
    payload: unknown,
  ): Promise<void> {
    const room = this.realtimeTicketAccess.roomName(ticketId);

    const socketIds = [...(this.namespace.adapter.rooms.get(room) ?? [])];

    for (const socketId of socketIds) {
      const client = this.namespace.sockets.get(socketId);

      if (!client?.connected) {
        continue;
      }

      try {
        const user = await this.realtimeAuth.authenticate(client);

        const allowed = await this.realtimeTicketAccess.canReadTicket(
          ticketId,
          user,
        );

        if (!allowed) {
          await client.leave(room);
          continue;
        }

        if (client.connected && client.rooms.has(room)) {
          client.emit(eventName, payload);
        }
      } catch {
        client.disconnect();
      }
    }
  }
}
