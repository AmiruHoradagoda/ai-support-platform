import {
  Controller,
  Post,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

import type { AuthenticatedUser } from '../auth/types/authenticated-user';

import { AiSuggestionReviewService } from './ai-suggestion-review.service';

@Controller('ai-suggestions')
@Roles(ROLES.AGENT, ROLES.ADMIN)
export class AiSuggestionsController {
  constructor(private readonly reviewService: AiSuggestionReviewService) {}

  @Post(':suggestionId/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @Param('suggestionId', ParseUUIDPipe)
    suggestionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviewService.acceptTriage(suggestionId, user);
  }
}
