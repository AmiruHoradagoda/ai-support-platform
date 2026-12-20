import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class EditReplyDraftDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 4000)
  draft!: string;
}
