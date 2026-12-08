import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import * as argon2 from 'argon2';
import type { PrismaClient } from '../generated/prisma/client';

function requiredOrigin(environment: NodeJS.ProcessEnv, key: string): string {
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

// The caller owns the Prisma client's connection lifecycle.
// Share policy between CLI generation and the future NestJS integration.
export function createAuth(
  prisma: PrismaClient,
  environment: NodeJS.ProcessEnv = process.env,
) {
  const baseURL = requiredOrigin(environment, 'BETTER_AUTH_URL');
  const frontendOrigin = requiredOrigin(environment, 'FRONTEND_URL');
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

  return betterAuth({
    appName: 'AI Support Platform',
    baseURL,
    basePath: '/api/auth',
    secret,
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
      transaction: true,
    }),
    trustedOrigins: [baseURL, frontendOrigin],
    emailAndPassword: {
      enabled: true,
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
          type: ['CUSTOMER', 'AGENT', 'ADMIN'],
          required: true,
          defaultValue: 'CUSTOMER',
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
      database: { generateId: 'uuid' },
      cookiePrefix: 'ai-support',
    },
    rateLimit: { enabled: true, storage: 'memory' },
  });
}
