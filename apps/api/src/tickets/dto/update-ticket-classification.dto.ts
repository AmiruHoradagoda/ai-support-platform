import { IsEnum, ValidateIf } from 'class-validator';
import { TicketCategory, TicketPriority } from '../../generated/prisma/enums';

export class UpdateTicketClassificationDto {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(TicketCategory)
  category?: TicketCategory;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(TicketPriority)
  priority?: TicketPriority;
}
