import { Transform } from 'class-transformer';

import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  TicketStatus,
  TicketPriority,
  TicketCategory,
} from '../../generated/prisma/enums';

import { TicketPaginationDto } from './ticket-pagination.dto';

export class TicketListDto extends TicketPaginationDto {
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @IsOptional()
  @IsEnum(TicketCategory)
  category?: TicketCategory;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  search?: string;

  @IsIn(['createdAt', 'updatedAt', 'priority'])
  sortBy: 'createdAt' | 'updatedAt' | 'priority' = 'createdAt';

  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';
}

export class TicketQueueDto extends TicketListDto {
  @IsOptional()
  @IsIn(['assigned', 'unassigned'])
  assignment?: 'assigned' | 'unassigned';
}
