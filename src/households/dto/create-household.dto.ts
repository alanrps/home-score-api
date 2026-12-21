import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateHouseholdDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}
