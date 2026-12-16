import type { Request } from 'express';
import type { UserSession } from '@thallesp/nestjs-better-auth';

import type { ApplicationAuth } from '../auth.config';
import type { AuthenticatedUser } from './authenticated-user';

export interface AuthenticatedRequest extends Request {
  session?: UserSession<ApplicationAuth> | null;
  currentUser?: AuthenticatedUser;
}
