import { IsString, Length } from 'class-validator';

export class AddChecklistItemDto {
  @IsString()
  @Length(1, 120)
  text: string;
}
