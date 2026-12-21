import { IsString, Length } from 'class-validator';

export class JoinHouseholdDto {
  @IsString()
  @Length(6, 12)
  inviteCode: string;
}
