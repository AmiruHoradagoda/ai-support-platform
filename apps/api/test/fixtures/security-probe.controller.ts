import { Controller, Get } from '@nestjs/common';

import { Roles } from '../../src/auth/decorators/roles.decorator';
import { Public } from '../../src/auth/decorators/public.decorator';
import { ROLES } from '../../src/auth/types/role';

@Controller('testing/security')
@Roles(ROLES.ADMIN)
export class SecurityProbeController {
  @Get('admin')
  adminOnly() {
    return { allowed: true };
  }

  @Get('staff')
  @Roles(ROLES.ADMIN, ROLES.AGENT)
  staffOnly() {
    return { allowed: true };
  }

  @Get('conflict')
  @Public()
  conflictingPolicy() {
    return { allowed: true };
  }
}

// Test the reverse conflict: a public controller with a restricted method.
@Controller('testing/public-policy')
@Public()
export class PublicPolicyController {
  @Get()
  @Roles(ROLES.ADMIN)
  conflict() {
    return { allowed: true };
  }
}
