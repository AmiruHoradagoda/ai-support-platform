import {
  Controller,
  Post,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';

import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { MessagesService } from '../messages/messages.service';
import { AiSuggestionReviewService } from './ai-suggestion-review.service';
import { EditTriageDto } from './dto/edit-triage.dto';
import { EditReplyDraftDto } from './dto/edit-reply-draft.dto';
@Controller('ai-suggestions')
@Roles(ROLES.AGENT, ROLES.ADMIN)
export class AiSuggestionsController {
  constructor(
    private readonly reviewService: AiSuggestionReviewService,
    private readonly messagesService: MessagesService,
  ) {}

  @Post(':suggestionId/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewService.acceptSuggestion(suggestionId, user);
  }

  @Post(':suggestionId/edit-triage')
  @HttpCode(HttpStatus.OK)
  editTriage(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EditTriageDto,
  ) {
    return this.reviewService.editTriage(suggestionId, user, dto);
  }
  @Post(':suggestionId/reject')
  @HttpCode(HttpStatus.OK)
  rejectSuggestion(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewService.rejectSuggestion(suggestionId, user);
  }
  @Post(':suggestionId/edit-reply-draft')
  @HttpCode(HttpStatus.OK)
  editReplyDraft(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EditReplyDraftDto,
  ) {
    return this.reviewService.editReplyDraft(suggestionId, user, dto);
  }

  @Post(':suggestionId/send')
  @HttpCode(HttpStatus.OK)
  sendApprovedReply(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.messagesService.sendApprovedReply(suggestionId, user);
  }
}
