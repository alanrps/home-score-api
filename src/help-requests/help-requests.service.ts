import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { HelpRequest, HelpRequestStatus } from './entities/help-request.entity';
import { TaskInstance, TaskInstanceStatus } from '../tasks/entities/task-instance.entity';
import { User } from '../users/entities/user.entity';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class HelpRequestsService {
  constructor(
    @InjectRepository(HelpRequest) private readonly helpRequestsRepo: Repository<HelpRequest>,
    @InjectRepository(TaskInstance) private readonly instancesRepo: Repository<TaskInstance>,
    @InjectRepository(HouseholdMember) private readonly membersRepo: Repository<HouseholdMember>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(householdId: string, taskId: string, requester: User): Promise<HelpRequest> {
    const instance = await this.instancesRepo.findOne({
      where: { task: { id: taskId, household: { id: householdId } }, status: TaskInstanceStatus.PENDING },
      relations: ['task', 'task.assignedUser', 'task.household'],
      order: { dueAt: 'ASC' },
    });
    if (!instance) {
      throw new BadRequestException('Não há ocorrência pendente para esta tarefa.');
    }
    if (instance.dueAt.getTime() <= Date.now()) {
      throw new BadRequestException('Só é possível pedir ajuda antes do prazo da tarefa.');
    }

    const assignedUser = instance.task.assignedUser;
    if (assignedUser && assignedUser.id !== requester.id) {
      throw new ForbiddenException('Só o responsável pela tarefa pode pedir ajuda nela.');
    }

    const existing = await this.helpRequestsRepo.findOne({
      where: { taskInstance: { id: instance.id }, status: In([HelpRequestStatus.OPEN, HelpRequestStatus.ACCEPTED]) },
    });
    if (existing) {
      throw new BadRequestException('Já existe um pedido de ajuda em aberto para esta tarefa.');
    }

    const helpRequest = this.helpRequestsRepo.create({ taskInstance: instance, requester, status: HelpRequestStatus.OPEN });
    await this.helpRequestsRepo.save(helpRequest);

    const otherMembers = await this.membersRepo.find({
      where: { household: { id: householdId } },
      relations: ['user'],
    });
    const recipients = otherMembers.map((m) => m.user).filter((u) => u.id !== requester.id);
    await this.notificationsService.notifyMany({
      householdId,
      users: recipients,
      type: NotificationType.HELP_REQUESTED,
      content: `${requester.name} pediu ajuda na tarefa "${instance.task.title}".`,
    });

    return helpRequest;
  }

  async listByHousehold(householdId: string): Promise<HelpRequest[]> {
    return this.helpRequestsRepo.find({
      where: { taskInstance: { task: { household: { id: householdId } } } },
      relations: ['requester', 'acceptedBy', 'taskInstance', 'taskInstance.task'],
      order: { createdAt: 'DESC' },
    });
  }

  async accept(householdId: string, helpRequestId: string, user: User): Promise<HelpRequest> {
    const helpRequest = await this.helpRequestsRepo.findOne({
      where: { id: helpRequestId },
      relations: ['requester', 'taskInstance', 'taskInstance.task'],
    });
    if (!helpRequest) {
      throw new NotFoundException('Pedido de ajuda não encontrado.');
    }
    if (helpRequest.status !== HelpRequestStatus.OPEN) {
      throw new BadRequestException('Este pedido de ajuda não está mais aberto.');
    }
    if (helpRequest.requester.id === user.id) {
      throw new ForbiddenException('Você não pode aceitar o próprio pedido de ajuda.');
    }

    helpRequest.status = HelpRequestStatus.ACCEPTED;
    helpRequest.acceptedBy = user;
    await this.helpRequestsRepo.save(helpRequest);

    await this.notificationsService.notify({
      householdId,
      user: helpRequest.requester,
      type: NotificationType.HELP_ACCEPTED,
      content: `${user.name} aceitou ajudar na tarefa "${helpRequest.taskInstance.task.title}".`,
    });

    return helpRequest;
  }

  // Chamado pelo fluxo de conclusão/atraso de tarefa (TasksService/SchedulerService).
  async findActiveForInstance(instanceId: string): Promise<HelpRequest | null> {
    return this.helpRequestsRepo.findOne({
      where: { taskInstance: { id: instanceId }, status: In([HelpRequestStatus.OPEN, HelpRequestStatus.ACCEPTED]) },
      relations: ['requester', 'acceptedBy'],
    });
  }

  async markDone(helpRequestId: string): Promise<void> {
    await this.helpRequestsRepo.update(helpRequestId, { status: HelpRequestStatus.DONE, resolvedAt: new Date() });
  }

  async expire(helpRequestId: string): Promise<void> {
    await this.helpRequestsRepo.update(helpRequestId, { status: HelpRequestStatus.EXPIRED, resolvedAt: new Date() });
  }
}
