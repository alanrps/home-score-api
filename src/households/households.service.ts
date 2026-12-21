import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { Household } from './entities/household.entity';
import { HouseholdMember, HouseholdRole } from './entities/household-member.entity';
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

  async listForUser(userId: string): Promise<Household[]> {
    const memberships = await this.membersRepo.find({
      where: { user: { id: userId } },
      relations: ['household'],
    });
    return memberships.map((m) => m.household);
  }

  async findByIdOrThrow(id: string): Promise<Household> {
    const household = await this.householdsRepo.findOne({ where: { id } });
    if (!household) {
      throw new NotFoundException('Household não encontrado.');
    }
    return household;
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
      throw new ConflictException('Você já é membro deste household.');
    }

    const membership = this.membersRepo.create({ household, user, role: HouseholdRole.MEMBER });
    return this.membersRepo.save(membership);
  }

  private generateInviteCode(): string {
    return randomBytes(5).toString('hex').toUpperCase();
  }
}
