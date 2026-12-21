import { IsIn } from 'class-validator';

export class ResolveContestDto {
  @IsIn(['revert', 'keep'])
  decision: 'revert' | 'keep';
}
