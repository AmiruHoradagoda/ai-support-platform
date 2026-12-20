import { Transform } from 'class-transformer';
import { IsEnum, IsString, Length } from 'class-validator';
import { TicketCategory, TicketPriority } from '../../generated/prisma/client';

export class EditTriageDto {
  @IsEnum(TicketCategory)
  category!: TicketCategory;

  @IsEnum(TicketPriority)
  priority!: TicketPriority;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 500)
  summary!: string;
}
