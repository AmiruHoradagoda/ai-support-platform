import {
  Controller,
  Post,
  Param,
  Body,
  ParseUUIDPipe,
  Get,
  Query,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ROLES } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { MessageListDto } from './dto/message-list.dto';

@Controller('tickets/:ticketId/messages')
@Roles(ROLES.CUSTOMER, ROLES.AGENT, ROLES.ADMIN)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  sendMessage(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(ticketId, user, dto);
  }

  @Get()
  listMessages(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() dto: MessageListDto,
  ) {
    return this.messagesService.listMessages(ticketId, user, dto);
  }
}
