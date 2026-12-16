import {
  Controller,
  Get,
  NotImplementedException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';

@Controller('users/agents')
@Roles(ROLES.ADMIN)
export class StaffController {
  @Post()
  createAgent(): never {
    // TODO: Validate input and create a support agent through StaffService.
    throw new NotImplementedException('Agent creation is not implemented');
  }

  @Get()
  listAgents(): never {
    // TODO: List support agents through StaffService.
    throw new NotImplementedException('Agent listing is not implemented');
  }

  @Patch(':agentId/disable')
  disableAgent(@Param('agentId', ParseUUIDPipe) agentId: string): never {
    // TODO: Disable the agent and revoke their sessions in one transaction.
    throw new NotImplementedException(
      `Agent disabling and session revocation are not implemented for ${agentId}`,
    );
  }
}
