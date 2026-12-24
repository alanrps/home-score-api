import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { Household } from './entities/household.entity';
import { HouseholdMember, HouseholdRole } from './entities/household-member.entity';
import { Task } from '../tasks/entities/task.entity';
import { User } from '../users/entities/user.entity';
import { CreateHouseholdDto } from './dto/create-household.dto';

@Injectable()
export class HouseholdsService {
  constructor(
    @InjectRepository(Household) private readonly householdsRepo: Repository<Household>,
    @InjectRepository(HouseholdMember) private readonly membersRepo: Repository<HouseholdMember>,
  ) {}

  async create(owner: User, dto: CreateHouseholdDto): Promise<Household> {
    const household = this.householdsRepo.create({
      name: dto.name,
      timezone: dto.timezone ?? 'America/Sao_Paulo',
      inviteCode: this.generateInviteCode(),
    });
    await this.householdsRepo.save(household);

    const membership = this.membersRepo.create({ household, user: owner, role: HouseholdRole.OWNER });
    await this.membersRepo.save(membership);

    return household;
  }

  async listForUser(userId: string): Promise<Array<Household & { role: HouseholdRole }>> {
    const memberships = await this.membersRepo.find({
      where: { user: { id: userId } },
      relations: ['household'],
    });
    // `role` permite à lista mostrar editar/apagar só para o dono.
    return memberships.map((m) => ({ ...m.household, role: m.role }));
  }

  async findByIdOrThrow(id: string): Promise<Household> {
    const household = await this.householdsRepo.findOne({ where: { id } });
    if (!household) {
      throw new NotFoundException('Casa não encontrada.');
    }
    return household;
  }

  async rename(householdId: string, name: string): Promise<Household> {
    const household = await this.findByIdOrThrow(householdId);
    household.name = name;
    return this.householdsRepo.save(household);
  }

  // Membros, tarefas, cômodos, pontuação, regras e notificações saem junto
  // pelas FKs com onDelete: CASCADE.
  async remove(householdId: string): Promise<void> {
    const household = await this.findByIdOrThrow(householdId);
    await this.householdsRepo.remove(household);
  }

  // O histórico de pontuação fica; só o vínculo sai e as tarefas do ex-membro
  // ficam sem responsável (para o job de atraso não penalizar quem já saiu).
  async removeMember(householdId: string, userId: string, actor: HouseholdMember): Promise<void> {
    if (actor.user.id !== userId && actor.role !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Só o dono pode remover outros membros.');
    }
    const membership = await this.membersRepo.findOne({
      where: { household: { id: householdId }, user: { id: userId } },
    });
    if (!membership) {
      throw new NotFoundException('Membro não encontrado nesta casa.');
    }
    if (membership.role === HouseholdRole.OWNER) {
      throw new BadRequestException('O dono não pode sair da casa. Se quiser, apague a casa.');
    }

    await this.membersRepo.manager.transaction(async (manager) => {
      await manager.update(Task, { household: { id: householdId }, assignedUser: { id: userId } }, { assignedUser: null });
      await manager.remove(membership);
    });
  }

  async listMembers(householdId: string): Promise<HouseholdMember[]> {
    return this.membersRepo.find({
      where: { household: { id: householdId } },
      relations: ['user'],
    });
  }

  async join(user: User, inviteCode: string): Promise<HouseholdMember> {
    const household = await this.householdsRepo.findOne({ where: { inviteCode } });
    if (!household) {
      throw new NotFoundException('Código de convite inválido.');
    }

    const existing = await this.membersRepo.findOne({
      where: { household: { id: household.id }, user: { id: user.id } },
    });
    if (existing) {
      throw new ConflictException('Você já é membro desta casa.');
    }

    const membership = this.membersRepo.create({ household, user, role: HouseholdRole.MEMBER });
    return this.membersRepo.save(membership);
  }

  private generateInviteCode(): string {
    return randomBytes(5).toString('hex').toUpperCase();
  }
}
