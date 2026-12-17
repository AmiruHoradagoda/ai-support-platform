import { IsEnum } from 'class-validator';
import { TicketStatus } from '../../generated/prisma/enums';

export class ChangeTicketStatusDto {
  @IsEnum(TicketStatus)
  status!: TicketStatus;
}
