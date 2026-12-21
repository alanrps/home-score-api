import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class UpdateGroupRulesDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  penaltyPoints?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  lateCompletionRatio?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  helpBonusRatio?: number;
}
