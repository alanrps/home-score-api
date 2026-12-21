import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { Task } from '../tasks/entities/task.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { ScoreEntry } from '../scoring/entities/score-entry.entity';
import { HelpRequest } from '../help-requests/entities/help-request.entity';
import { Notification } from '../notifications/entities/notification.entity';

// Direito de portabilidade / acesso aos dados pessoais (LGPD, art. 18, e
// seção 9 do documento de concepção). Reúne, num único JSON, tudo o que o
// próprio usuário criou ou gerou na plataforma — nunca dados de terceiros.
@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(HouseholdMember) private readonly membersRepo: Repository<HouseholdMember>,
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    @InjectRepository(TaskInstance) private readonly instancesRepo: Repository<TaskInstance>,
    @InjectRepository(ScoreEntry) private readonly scoreRepo: Repository<ScoreEntry>,
    @InjectRepository(HelpRequest) private readonly helpRequestsRepo: Repository<HelpRequest>,
    @InjectRepository(Notification) private readonly notificationsRepo: Repository<Notification>,
  ) {}

  async exportUserData(userId: string) {
    const user = await this.usersRepo.findOneOrFail({ where: { id: userId } });

    const [memberships, tasksCreated, tasksCompleted, scoreEntries, helpRequestsMade, helpRequestsAccepted, notifications] =
      await Promise.all([
        this.membersRepo.find({ where: { user: { id: userId } }, relations: ['household'] }),
        this.tasksRepo.find({ where: { createdBy: { id: userId } }, relations: ['household'] }),
        this.instancesRepo.find({ where: { completedBy: { id: userId } }, relations: ['task'] }),
        this.scoreRepo.find({ where: { user: { id: userId } }, relations: ['household'] }),
        this.helpRequestsRepo.find({ where: { requester: { id: userId } }, relations: ['taskInstance', 'taskInstance.task'] }),
        this.helpRequestsRepo.find({ where: { acceptedBy: { id: userId } }, relations: ['taskInstance', 'taskInstance.task'] }),
        this.notificationsRepo.find({ where: { user: { id: userId } } }),
      ]);

    return {
      exportedAt: new Date().toISOString(),
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
      households: memberships.map((m) => ({
        householdId: m.household.id,
        householdName: m.household.name,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
      tasksCreated: tasksCreated.map((t) => ({
        id: t.id,
        householdId: t.household.id,
        title: t.title,
        category: t.category,
        basePoints: t.basePoints,
        createdAt: t.createdAt,
      })),
      tasksCompleted: tasksCompleted.map((i) => ({
        taskInstanceId: i.id,
        taskTitle: i.task.title,
        dueAt: i.dueAt,
        completedAt: i.completedAt,
        status: i.status,
      })),
      scoreEntries: scoreEntries.map((e) => ({
        id: e.id,
        householdId: e.household.id,
        type: e.type,
        points: e.points,
        reason: e.reason,
        status: e.status,
        createdAt: e.createdAt,
      })),
      helpRequestsMade: helpRequestsMade.map((h) => ({
        id: h.id,
        taskTitle: h.taskInstance.task.title,
        status: h.status,
        createdAt: h.createdAt,
      })),
      helpRequestsAccepted: helpRequestsAccepted.map((h) => ({
        id: h.id,
        taskTitle: h.taskInstance.task.title,
        status: h.status,
        createdAt: h.createdAt,
      })),
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        content: n.content,
        read: n.read,
        createdAt: n.createdAt,
      })),
    };
  }
}
