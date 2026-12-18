import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import type { Request } from 'express';

import { getTrustedOrigins } from '../../auth/auth.config';

@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

  private readonly trustedOrigins = getTrustedOrigins();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (context.getType() === 'ws') {
      return true;
    }
    if (this.safeMethods.has(request.method)) {
      return true;
    }

    const origin = request.get('origin');

    if (!origin || !this.trustedOrigins.includes(origin)) {
      throw new ForbiddenException('Untrusted request origin');
    }

    if (request.get('x-csrf-protection') !== '1') {
      throw new ForbiddenException('CSRF protection header is required');
    }

    const contentLength = request.get('content-length');

    const hasBody =
      request.get('transfer-encoding') !== undefined ||
      (contentLength !== undefined && contentLength !== '0');

    if (hasBody && !request.is('application/json')) {
      throw new UnsupportedMediaTypeException(
        'Content-Type must be application/json',
      );
    }

    return true;
  }
}
