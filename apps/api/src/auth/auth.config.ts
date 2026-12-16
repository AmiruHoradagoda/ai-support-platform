import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import * as argon2 from 'argon2';
import type { PrismaClient } from '../generated/prisma/client';
import { isRole, ROLES } from './types/role';

export function requiredOrigin(
  environment: NodeJS.ProcessEnv,
  key: string,
): string {
  const value = environment[key];
  if (!value) throw new Error(`${key} is required`);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${key} must be an HTTP(S) origin`);
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.hostname.includes('*') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${key} must be an HTTP(S) origin`);
  }
  if (environment.NODE_ENV === 'production' && url.protocol !== 'https:') {
    throw new Error(`${key} must use HTTPS in production`);
  }
  return url.origin;
}

export function getTrustedOrigins(
  environment: NodeJS.ProcessEnv = process.env,
): [string, string] {
  return [
    requiredOrigin(environment, 'BETTER_AUTH_URL'),
    requiredOrigin(environment, 'FRONTEND_URL'),
  ];
}

// The caller owns the Prisma client's connection lifecycle.
// Share policy between CLI generation and the future NestJS integration.
export function createAuth(
  prisma: PrismaClient,
  environment: NodeJS.ProcessEnv = process.env,
) {
  if (
    environment.NODE_ENV &&
    !['development', 'test', 'production'].includes(environment.NODE_ENV)
  ) {
    throw new Error('NODE_ENV must be development, test, or production');
  }
  const [baseURL, frontendOrigin] = getTrustedOrigins(environment);
  const secret = environment.BETTER_AUTH_SECRET;
  if (
    !secret ||
    secret.trim().length < 32 ||
    /^(<|YOUR_|replace[_-]|change[_-])/i.test(secret)
  ) {
    throw new Error(
      'BETTER_AUTH_SECRET must be a random secret of at least 32 characters',
    );
  }

  const auth = betterAuth({
    appName: 'AI Support Platform',
    baseURL,
    basePath: '/api/auth',
    secret,
    // ORM errors may contain query arguments; do not log auth payloads.
    logger: { disabled: true },
    // Let the outer handler redact unexpected errors before better-call logs
    // them. Normal Better Auth APIError responses keep their own status/body.
    onAPIError: { throw: true },
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
      transaction: true,
    }),
    trustedOrigins: [baseURL, frontendOrigin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: environment.NODE_ENV === 'production',
      autoSignIn: false,
      // Verification delivery is deferred for local development.
      requireEmailVerification: false,
      minPasswordLength: 15,
      maxPasswordLength: 128,
      password: {
        hash: (password) =>
          argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1,
          }),
        verify: ({ hash, password }) => argon2.verify(hash, password),
      },
    },
    user: {
      additionalFields: {
        role: {
          type: Object.values(ROLES),
          required: true,
          defaultValue: ROLES.CUSTOMER,
          input: false,
        },
        active: {
          type: 'boolean',
          required: true,
          defaultValue: true,
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    advanced: {
      // Better Auth otherwise skips these checks under NODE_ENV=test.
      // HTTP tests exercise the same origin/CSRF policy as the application.
      disableCSRFCheck: false,
      disableOriginCheck: false,
      database: { generateId: 'uuid' },
      cookiePrefix: 'ai-support',
    },
    rateLimit: { enabled: true, storage: 'memory' },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await prisma.user.findUnique({
              where: { id: session.userId },
              select: { active: true },
            });
            if (!user?.active) {
              throw new APIError('UNAUTHORIZED', {
                message: 'Unable to create an authenticated session',
              });
            }
          },
        },
      },
    },
  });

  const handler = auth.handler;
  auth.handler = async (request) => {
    try {
      // Mounted auth routes bypass Nest guards. Disabled users must still be
      // able to log out, while other authenticated operations check current state.
      const path = new URL(request.url).pathname.replace(/\/+$/, '');
      if (path !== '/api/auth/sign-out' && request.method !== 'OPTIONS') {
        const session = await auth.api.getSession({ headers: request.headers });
        if (session) {
          const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { active: true, role: true },
          });
          if (!user?.active || !isRole(user.role)) {
            return Response.json(
              { code: 'FORBIDDEN', message: 'Account is unavailable' },
              { status: 403 },
            );
          }
        }
      }
      return await handler(request);
    } catch {
      return Response.json(
        {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Authentication request failed',
        },
        { status: 500 },
      );
    }
  };
  return auth;
}

export type ApplicationAuth = ReturnType<typeof createAuth>;
