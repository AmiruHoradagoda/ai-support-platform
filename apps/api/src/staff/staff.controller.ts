import {
  Body,
  Controller,
  Get,
  NotImplementedException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { StaffService } from './staff.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { ListAgentsDto } from './dto/list-agents.dto';

@Controller('users/agents')
@Roles(ROLES.ADMIN)
export class StaffController {
  constructor(private readonly staffService: StaffService) {}
  @Post()
  createAgent(@Body() dto: CreateAgentDto) {
    return this.staffService.createAgent(dto);
  }

  @Get()
  listAgents(@Query() dto: ListAgentsDto) {
    return this.staffService.listAgents(dto);
  }

  @Patch(':agentId/disable')
  disableAgent(@Param('agentId', ParseUUIDPipe) agentId: string): never {
    // TODO: Disable the agent and revoke their sessions in one transaction.
    throw new NotImplementedException(
      `Agent disabling and session revocation are not implemented for ${agentId}`,
    );
  }
}
