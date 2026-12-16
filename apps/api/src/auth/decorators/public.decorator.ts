import { applyDecorators, SetMetadata } from '@nestjs/common';

import { AllowAnonymous } from '@thallesp/nestjs-better-auth';

export const IS_PUBLIC_KEY = 'app:is-public';

export const Public = () =>
  applyDecorators(AllowAnonymous(), SetMetadata(IS_PUBLIC_KEY, true));
