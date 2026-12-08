import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { SafeExceptionFilter } from './safe-exception.filter';

// Shared by bootstrap and HTTP integration tests. The auth module supplies
// JSON/urlencoded parsing for non-auth routes; auth receives the raw stream.
export function configureApplication(app: INestApplication): void {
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
