import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Task, TaskRecurrence } from '../tasks/entities/task.entity';
import { TaskInstance, TaskInstanceStatus } from '../tasks/entities/task-instance.entity';
import { ScoringService } from '../scoring/scoring.service';
import { HelpRequestsService } from '../help-requests/help-requests.service';
import { HelpRequestStatus } from '../help-requests/entities/help-request.entity';

// Margem de tolerância fixa para todo o sistema (seção 4/5 do documento de concepção).
const TOLERANCE_HOURS = 2;

const RECURRENCE_INTERVAL_DAYS: Partial<Record<TaskRecurrence, number>> = {
  [TaskRecurrence.DAILY]: 1,
  [TaskRecurrence.WEEKLY]: 7,
};

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    @InjectRepository(TaskInstance) private readonly instancesRepo: Repository<TaskInstance>,
    private readonly scoringService: ScoringService,
    private readonly helpRequestsService: HelpRequestsService,
  ) {}

  // Roda a cada 5 minutos: aplica penalidade automática pós-tolerância (seção 5).
  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkLateTasks(): Promise<void> {
    const cutoff = new Date(Date.now() - TOLERANCE_HOURS * 60 * 60 * 1000);

    const overdue = await this.instancesRepo.find({
      where: { status: TaskInstanceStatus.PENDING, dueAt: LessThan(cutoff) },
      relations: ['task', 'task.household', 'task.assignedUser'],
    });

    for (const instance of overdue) {
      instance.status = TaskInstanceStatus.LATE;
      await this.instancesRepo.save(instance);

      // Um pedido de ajuda em aberto (ninguém aceitou) perde o sentido
      // quando a tarefa já passou da margem de tolerância — expira sem
      // gerar penalidade extra (seção 5: "pedir ajuda e ninguém aceitar").
      const helpRequest = await this.helpRequestsService.findActiveForInstance(instance.id);
      if (helpRequest?.status === HelpRequestStatus.OPEN) {
        await this.helpRequestsService.expire(helpRequest.id);
      }

      const task = instance.task;
      // Tarefas sem responsável fixo (assignmentType "free") não têm um único
      // morador a penalizar — fica marcada como atrasada, sem penalidade.
      if (!task.assignedUser) {
        continue;
      }

      const rule = await this.scoringService.getOrCreateGroupRules(task.household.id);
      await this.scoringService.registerPenalty({
        householdId: task.household.id,
        user: task.assignedUser,
        points: rule.penaltyPoints,
        reason: `Tarefa atrasada: ${task.title}`,
        taskInstance: instance,
      });
    }

    if (overdue.length > 0) {
      this.logger.log(`${overdue.length} ocorrência(s) marcada(s) como atrasada(s).`);
    }
  }

  // Roda a cada hora: garante que tarefas recorrentes tenham sempre uma próxima ocorrência.
  @Cron(CronExpression.EVERY_HOUR)
  async generateRecurringInstances(): Promise<void> {
    const recurringTasks = await this.tasksRepo.find({
      where: [{ recurrence: TaskRecurrence.DAILY }, { recurrence: TaskRecurrence.WEEKLY }],
      relations: ['instances'],
    });

    let created = 0;
    for (const task of recurringTasks) {
      const hasOpenInstance = task.instances.some((i) => i.status === TaskInstanceStatus.PENDING);
      if (hasOpenInstance || task.instances.length === 0) {
        continue;
      }

      const intervalDays = RECURRENCE_INTERVAL_DAYS[task.recurrence];
      if (!intervalDays) continue;

      const lastDueAt = task.instances.reduce((latest, i) => (i.dueAt > latest ? i.dueAt : latest), task.instances[0].dueAt);
      const intervalMs = intervalDays * 24 * 60 * 60 * 1000;
      // Sempre avança ao menos um intervalo a partir do último prazo — mesmo
      // que a tarefa tenha sido concluída antes do prazo — e depois continua
      // avançando em múltiplos até cair no futuro, sem gerar um backlog de
      // ocorrências perdidas caso o job fique parado por um tempo.
      let nextDueAt = new Date(lastDueAt.getTime() + intervalMs);
      while (nextDueAt.getTime() <= Date.now()) {
        nextDueAt = new Date(nextDueAt.getTime() + intervalMs);
      }

      const instance = this.instancesRepo.create({ task, dueAt: nextDueAt });
      await this.instancesRepo.save(instance);
      created++;
    }

    if (created > 0) {
      this.logger.log(`${created} nova(s) ocorrência(s) de tarefa recorrente gerada(s).`);
    }
  }
}
