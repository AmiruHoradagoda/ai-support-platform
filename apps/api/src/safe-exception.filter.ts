import {
  ArgumentsHost,
  Catch,
  HttpException,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
// Prisma/auth exceptions can contain session tokens or query arguments.
// Expected HTTP errors retain their contract; unknown errors expose no payload.
@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() === 'ws') {
      const client = host.switchToWs().getClient<Socket>();

      const error =
        exception instanceof WsException ? exception.getError() : undefined;

      client.emit('exception', {
        status: 'error',
        message: typeof error === 'string' ? error : 'Request failed',
      });

      return;
    }

    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      response
        .status(exception.getStatus())
        .json(
          typeof body === 'string'
            ? { statusCode: exception.getStatus(), message: body }
            : body,
        );
      return;
    }
    response
      .status(500)
      .json({ statusCode: 500, message: 'Internal server error' });
  }
}
