import { IsEnum, IsOptional } from 'class-validator';

import { AiJobType } from '../../generated/prisma/enums';
import { AiJobListDto } from './ai-job-list.dto';

export class AiSuggestionListDto extends AiJobListDto {
  @IsOptional()
  @IsEnum(AiJobType)
  type?: AiJobType;
}
