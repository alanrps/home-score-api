import { IsOptional, IsString, Length, MinLength } from 'class-validator';

export class CreateRoomDto {
  @IsString()
  @MinLength(1)
  @Length(1, 60)
  name: string;

  @IsOptional()
  @IsString()
  @Length(1, 8)
  emoji?: string;
}
