import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScoreEntry, ScoreEntryStatus, ScoreEntryType } from '../scoring/entities/score-entry.entity';
import { TaskInstance, TaskInstanceStatus } from '../tasks/entities/task-instance.entity';
import { HelpRequest, HelpRequestStatus } from '../help-requests/entities/help-request.entity';
import { TaskCategory } from '../tasks/entities/task.entity';

export interface CategoryBreakdown {
  category: TaskCategory;
  points: number;
}

export interface MemberReport {
  userId: string;
  totalPoints: number;
  totalGain: number;
  totalPenalty: number;
  tasksCompletedOnTime: number;
  tasksCompletedLate: number;
  tasksMissed: number;
  helpGiven: number;
  helpReceived: number;
  pointsByCategory: CategoryBreakdown[];
}

// Seção "Histórico e relatórios por morador" do roadmap (Fase 4) — um
// resumo agregado do desempenho de um morador dentro de um household,
// sobre o mesmo histórico já usado pelos placares (nenhuma tabela nova).
@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(ScoreEntry) private readonly scoreRepo: Repository<ScoreEntry>,
    @InjectRepository(TaskInstance) private readonly instancesRepo: Repository<TaskInstance>,
    @InjectRepository(HelpRequest) private readonly helpRequestsRepo: Repository<HelpRequest>,
  ) {}

  async buildMemberReport(householdId: string, userId: string): Promise<MemberReport> {
    const [totals, tasksCompletedOnTime, tasksCompletedLate, tasksMissed, helpGiven, helpReceived, pointsByCategory] =
      await Promise.all([
        this.totalsFor(householdId, userId),
        this.instancesRepo.count({
          where: { completedBy: { id: userId }, status: TaskInstanceStatus.DONE, task: { household: { id: householdId } } },
        }),
        // completedAt > dueAt distingue concluída-com-atraso de concluída-no-prazo, sem precisar de outro status.
        this.countLateCompletions(householdId, userId),
        this.instancesRepo.count({
          where: {
            status: TaskInstanceStatus.LATE,
            task: { household: { id: householdId }, assignedUser: { id: userId } },
          },
        }),
        this.helpRequestsRepo.count({
          where: { acceptedBy: { id: userId }, status: HelpRequestStatus.DONE, taskInstance: { task: { household: { id: householdId } } } },
        }),
        this.helpRequestsRepo.count({
          where: { requester: { id: userId }, status: HelpRequestStatus.DONE, taskInstance: { task: { household: { id: householdId } } } },
        }),
        this.pointsByCategoryFor(householdId, userId),
      ]);

    return {
      userId,
      totalPoints: totals.gain - totals.penalty,
      totalGain: totals.gain,
      totalPenalty: totals.penalty,
      tasksCompletedOnTime: tasksCompletedOnTime - tasksCompletedLate,
      tasksCompletedLate,
      tasksMissed,
      helpGiven,
      helpReceived,
      pointsByCategory,
    };
  }

  private async countLateCompletions(householdId: string, userId: string): Promise<number> {
    return this.instancesRepo
      .createQueryBuilder('instance')
      .innerJoin('instance.task', 'task')
      .where('task.household_id = :householdId', { householdId })
      .andWhere('instance.completed_by = :userId', { userId })
      .andWhere('instance.status = :status', { status: TaskInstanceStatus.DONE })
      .andWhere('instance.completed_at > instance.due_at')
      .getCount();
  }

  private async totalsFor(householdId: string, userId: string): Promise<{ gain: number; penalty: number }> {
    const rows = await this.scoreRepo
      .createQueryBuilder('entry')
      .where('entry.household_id = :householdId', { householdId })
      .andWhere('entry.user_id = :userId', { userId })
      .andWhere('entry.status = :status', { status: ScoreEntryStatus.APPLIED })
      .select('entry.type', 'type')
      .addSelect('SUM(entry.points)', 'total')
      .groupBy('entry.type')
      .getRawMany();

    const gain = Number(rows.find((r) => r.type === ScoreEntryType.GAIN)?.total ?? 0);
    const penalty = Number(rows.find((r) => r.type === ScoreEntryType.PENALTY)?.total ?? 0);
    return { gain, penalty };
  }

  private async pointsByCategoryFor(householdId: string, userId: string): Promise<CategoryBreakdown[]> {
    const rows = await this.scoreRepo
      .createQueryBuilder('entry')
      .innerJoin('entry.taskInstance', 'instance')
      .innerJoin('instance.task', 'task')
      .where('entry.household_id = :householdId', { householdId })
      .andWhere('entry.user_id = :userId', { userId })
      .andWhere('entry.status = :status', { status: ScoreEntryStatus.APPLIED })
      .select('task.category', 'category')
      .addSelect("SUM(CASE WHEN entry.type = 'gain' THEN entry.points ELSE -entry.points END)", 'points')
      .groupBy('task.category')
      .getRawMany();

    return rows.map((row) => ({ category: row.category, points: Number(row.points) }));
  }
}
