import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { SafeExceptionFilter } from './safe-exception.filter';
import { ActiveUserGuard } from './auth/guards/active-user.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { getTrustedOrigins } from './auth/auth.config';
import { CsrfGuard } from './auth/guards/csrf.guard';
// Shared by bootstrap and HTTP integration tests. The auth module supplies
// JSON/urlencoded parsing for non-auth routes; auth receives the raw stream.
export function configureApplication(app: INestApplication): void {
  app.enableCors({
    origin: getTrustedOrigins(),

    credentials: true,

    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Protection'],
  });

  app.useGlobalGuards(
    app.get(ActiveUserGuard),
    app.get(RolesGuard),
    app.get(CsrfGuard),
  );
  app.useGlobalFilters(new SafeExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: { target: false, value: false },
    }),
  );
  app.enableShutdownHooks();
}
