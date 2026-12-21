import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DateTime } from 'luxon';
import { ScoreEntry, ScoreEntryStatus, ScoreEntryType } from './entities/score-entry.entity';
import { GroupRules } from './entities/group-rules.entity';
import { User } from '../users/entities/user.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { Household } from '../households/entities/household.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

export interface UserScore {
  userId: string;
  name: string;
  totalPoints: number;
}

export interface Leaderboards {
  weekly: UserScore[];
  monthly: UserScore[];
  total: UserScore[];
}

const DEFAULT_PENALTY_POINTS = 10;
const DEFAULT_LATE_COMPLETION_RATIO = 0.5;
const DEFAULT_HELP_BONUS_RATIO = 0.5;

@Injectable()
export class ScoringService {
  constructor(
    @InjectRepository(ScoreEntry) private readonly scoreRepo: Repository<ScoreEntry>,
    @InjectRepository(GroupRules) private readonly groupRulesRepo: Repository<GroupRules>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async registerGain(params: {
    householdId: string;
    user: User;
    points: number;
    reason: string;
    taskInstance?: TaskInstance;
  }): Promise<ScoreEntry> {
    return this.createEntry({ ...params, type: ScoreEntryType.GAIN });
  }

  async registerPenalty(params: {
    householdId: string;
    user: User;
    points: number;
    reason: string;
    taskInstance?: TaskInstance;
  }): Promise<ScoreEntry> {
    const entry = await this.createEntry({ ...params, type: ScoreEntryType.PENALTY });
    await this.notificationsService.notify({
      householdId: params.householdId,
      user: params.user,
      type: NotificationType.PENALTY_APPLIED,
      content: `Você recebeu uma penalidade de ${params.points} pontos: ${params.reason}`,
    });
    return entry;
  }

  private createEntry(params: {
    householdId: string;
    user: User;
    points: number;
    reason: string;
    type: ScoreEntryType;
    taskInstance?: TaskInstance;
  }): Promise<ScoreEntry> {
    const entry = this.scoreRepo.create({
      household: { id: params.householdId } as Household,
      user: params.user,
      type: params.type,
      points: params.points,
      reason: params.reason,
      taskInstance: params.taskInstance ?? null,
      status: ScoreEntryStatus.APPLIED,
    });
    return this.scoreRepo.save(entry);
  }

  // Contesta um lançamento de penalidade — só quem foi penalizado pode contestar o próprio lançamento.
  async contest(entryId: string, requester: User): Promise<ScoreEntry> {
    const entry = await this.findEntryOrThrow(entryId);

    if (entry.user.id !== requester.id) {
      throw new ForbiddenException('Só é possível contestar uma penalidade recebida por você mesmo.');
    }
    if (entry.type !== ScoreEntryType.PENALTY || entry.status !== ScoreEntryStatus.APPLIED) {
      throw new BadRequestException('Só penalidades aplicadas podem ser contestadas.');
    }

    entry.status = ScoreEntryStatus.CONTESTED;
    return this.scoreRepo.save(entry);
  }

  // O administrador do grupo decide: reverte (some pra sempre) ou mantém aplicada.
  async resolveContest(entryId: string, decision: 'revert' | 'keep'): Promise<ScoreEntry> {
    const entry = await this.findEntryOrThrow(entryId);

    if (entry.status !== ScoreEntryStatus.CONTESTED) {
      throw new BadRequestException('Só é possível resolver lançamentos contestados.');
    }

    entry.status = decision === 'revert' ? ScoreEntryStatus.REVERTED : ScoreEntryStatus.APPLIED;
    await this.scoreRepo.save(entry);

    await this.notificationsService.notify({
      householdId: entry.household.id,
      user: entry.user,
      type: NotificationType.CONTEST_RESOLVED,
      content:
        decision === 'revert'
          ? 'Sua contestação foi aceita: a penalidade foi revertida.'
          : 'Sua contestação foi analisada: a penalidade foi mantida.',
    });

    return entry;
  }

  private async findEntryOrThrow(entryId: string): Promise<ScoreEntry> {
    const entry = await this.scoreRepo.findOne({ where: { id: entryId }, relations: ['user', 'household'] });
    if (!entry) {
      throw new NotFoundException('Lançamento de pontuação não encontrado.');
    }
    return entry;
  }

  // Histórico transparente de lançamentos do household (princípio central do produto — seção 1).
  async listEntries(householdId: string): Promise<ScoreEntry[]> {
    return this.scoreRepo.find({
      where: { household: { id: householdId } },
      relations: ['user', 'taskInstance', 'taskInstance.task'],
      order: { createdAt: 'DESC' },
    });
  }

  async getOrCreateGroupRules(householdId: string): Promise<GroupRules> {
    const existing = await this.groupRulesRepo.findOne({ where: { household: { id: householdId } } });
    if (existing) {
      return existing;
    }
    const created = this.groupRulesRepo.create({
      household: { id: householdId } as Household,
      penaltyPoints: DEFAULT_PENALTY_POINTS,
      lateCompletionRatio: DEFAULT_LATE_COMPLETION_RATIO,
      helpBonusRatio: DEFAULT_HELP_BONUS_RATIO,
    });
    return this.groupRulesRepo.save(created);
  }

  async updateGroupRules(
    householdId: string,
    updates: Partial<Pick<GroupRules, 'penaltyPoints' | 'lateCompletionRatio' | 'helpBonusRatio'>>,
  ): Promise<GroupRules> {
    const rule = await this.getOrCreateGroupRules(householdId);
    Object.assign(rule, updates);
    return this.groupRulesRepo.save(rule);
  }

  // Três placares (seção 6), todos agregados sobre o mesmo histórico de ScoreEntry — sem tabela própria.
  async leaderboards(householdId: string, timezone: string): Promise<Leaderboards> {
    const now = DateTime.now().setZone(timezone);
    const weekStart = now.set({ weekday: 1 }).startOf('day');
    const monthStart = now.startOf('month');

    const [weekly, monthly, total] = await Promise.all([
      this.totalsSince(householdId, weekStart.toJSDate()),
      this.totalsSince(householdId, monthStart.toJSDate()),
      this.totalsSince(householdId, null),
    ]);

    return { weekly, monthly, total };
  }

  private async totalsSince(householdId: string, since: Date | null): Promise<UserScore[]> {
    const qb = this.scoreRepo
      .createQueryBuilder('entry')
      .innerJoin('entry.user', 'user')
      .where('entry.household_id = :householdId', { householdId })
      .andWhere('entry.status = :status', { status: ScoreEntryStatus.APPLIED });

    if (since) {
      qb.andWhere('entry.created_at >= :since', { since });
    }

    const rows = await qb
      .select('user.id', 'userId')
      .addSelect('user.name', 'name')
      .addSelect(
        "SUM(CASE WHEN entry.type = 'gain' THEN entry.points ELSE -entry.points END)",
        'totalPoints',
      )
      .groupBy('user.id')
      .addGroupBy('user.name')
      .orderBy('totalPoints', 'DESC')
      .getRawMany();

    return rows.map((row) => ({
      userId: row.userId,
      name: row.name,
      totalPoints: Number(row.totalPoints),
    }));
  }
}
