import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HouseholdMember } from '../../households/entities/household-member.entity';

// Isolamento multi-tenant (seção 9 do documento): toda rota com :householdId
// precisa validar que o usuário autenticado é membro daquele household antes
// de tocar em qualquer dado dele.
@Injectable()
export class HouseholdMemberGuard implements CanActivate {
  constructor(
    @InjectRepository(HouseholdMember)
    private readonly membersRepo: Repository<HouseholdMember>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const householdId = request.params.householdId;
    const user = request.user;

    if (!householdId || !user) {
      return false;
    }

    const membership = await this.membersRepo.findOne({
      where: { household: { id: householdId }, user: { id: user.id } },
      relations: ['household', 'user'],
    });

    if (!membership) {
      throw new ForbiddenException('Você não é membro deste household.');
    }

    request.householdMembership = membership;
    return true;
  }
}
