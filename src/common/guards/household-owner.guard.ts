import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { HouseholdMember } from '../../households/entities/household-member.entity';

// Deve ser usado depois de HouseholdMemberGuard, que popula request.householdMembership.
@Injectable()
export class HouseholdOwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const membership: HouseholdMember | undefined = request.householdMembership;

    if (!membership || membership.role !== 'owner') {
      throw new ForbiddenException('Apenas o dono do household pode fazer isso.');
    }
    return true;
  }
}
