import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskRecurrence, TaskAssignmentType, TaskType } from './entities/task.entity';
import { TaskInstance, TaskInstanceStatus } from './entities/task-instance.entity';
import { ChecklistItem } from './entities/checklist-item.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { HouseholdMember, HouseholdRole } from '../households/entities/household-member.entity';
import { Room } from '../rooms/entities/room.entity';
import { User } from '../users/entities/user.entity';
import { ScoringService } from '../scoring/scoring.service';
import { HelpRequestsService } from '../help-requests/help-requests.service';
import { HelpRequestStatus } from '../help-requests/entities/help-request.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    @InjectRepository(TaskInstance) private readonly instancesRepo: Repository<TaskInstance>,
    @InjectRepository(ChecklistItem) private readonly checklistItemsRepo: Repository<ChecklistItem>,
    private readonly scoringService: ScoringService,
    private readonly helpRequestsService: HelpRequestsService,
  ) {}

  async create(householdId: string, createdBy: User, dto: CreateTaskDto): Promise<Task> {
    const task = this.tasksRepo.create({
      household: { id: householdId } as any,
      title: dto.title,
      category: dto.category,
      type: dto.type ?? TaskType.SIMPLE,
      recurrence: dto.recurrence ?? TaskRecurrence.ONCE,
      assignmentType: dto.assignmentType ?? TaskAssignmentType.FREE,
      basePoints: dto.basePoints,
      assignedUser: dto.assignedUserId ? ({ id: dto.assignedUserId } as any) : null,
      room: dto.roomId ? ({ id: dto.roomId } as any) : null,
      createdBy,
    });
    await this.tasksRepo.save(task);

    // Fase 1: cada tarefa nasce com uma única ocorrência aberta. A geração
    // automática de novas ocorrências para tarefas recorrentes é Fase 2.
    // Tarefas checklist nascem sem itens (seção 4: "até alguém ir ao
    // mercado, qualquer morador pode adicionar item").
    const instance = this.instancesRepo.create({ task, dueAt: new Date(dto.dueAt) });
    await this.instancesRepo.save(instance);

    return task;
  }

  async listByHousehold(householdId: string): Promise<Task[]> {
    return this.tasksRepo.find({
      where: { household: { id: householdId } },
      relations: ['assignedUser', 'createdBy', 'room', 'instances', 'instances.completedBy', 'checklistItems', 'checklistItems.addedBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(householdId: string, taskId: string, editor: HouseholdMember, dto: UpdateTaskDto): Promise<Task> {
    const task = await this.tasksRepo.findOne({
      where: { id: taskId, household: { id: householdId } },
      relations: ['createdBy', 'assignedUser', 'room'],
    });
    if (!task) {
      throw new NotFoundException('Tarefa não encontrada nesta casa.');
    }
    if (editor.role !== HouseholdRole.OWNER && task.createdBy?.id !== editor.user.id) {
      throw new ForbiddenException('Só o dono da casa ou quem criou a tarefa pode editá-la.');
    }

    // Valida tudo antes de gravar. Responsável e cômodo precisam ser deste
    // household, senão daria para referenciar dados de outro grupo.
    const manager = this.tasksRepo.manager;
    if (dto.assignedUserId) {
      const member = await manager.findOne(HouseholdMember, {
        where: { household: { id: householdId }, user: { id: dto.assignedUserId } },
      });
      if (!member) {
        throw new BadRequestException('O responsável precisa ser membro desta casa.');
      }
    }
    if (dto.roomId) {
      const room = await manager.findOne(Room, { where: { id: dto.roomId, household: { id: householdId } } });
      if (!room) {
        throw new BadRequestException('Cômodo não encontrado nesta casa.');
      }
    }
    const instance = dto.dueAt
      ? await this.instancesRepo.findOne({
          where: { task: { id: taskId }, status: TaskInstanceStatus.PENDING },
          order: { dueAt: 'ASC' },
        })
      : null;
    if (dto.dueAt && !instance) {
      throw new BadRequestException('Não há ocorrência pendente para mudar o prazo.');
    }

    const { assignedUserId, roomId, dueAt, ...fields } = dto;
    Object.assign(task, fields);
    if (assignedUserId !== undefined) {
      task.assignedUser = assignedUserId ? ({ id: assignedUserId } as any) : null;
    }
    if (roomId !== undefined) {
      task.room = roomId ? ({ id: roomId } as any) : null;
    }
    await this.tasksRepo.save(task);

    if (instance && dueAt) {
      instance.dueAt = new Date(dueAt);
      await this.instancesRepo.save(instance);
    }
    return task;
  }

  async addChecklistItem(householdId: string, taskId: string, addedBy: User, text: string): Promise<ChecklistItem> {
    const task = await this.findChecklistTaskOrThrow(householdId, taskId);
    const item = this.checklistItemsRepo.create({ task, text, addedBy });
    return this.checklistItemsRepo.save(item);
  }

  async toggleChecklistItem(householdId: string, taskId: string, itemId: string, checked: boolean): Promise<ChecklistItem> {
    await this.findChecklistTaskOrThrow(householdId, taskId);
    const item = await this.checklistItemsRepo.findOne({ where: { id: itemId, task: { id: taskId } } });
    if (!item) {
      throw new NotFoundException('Item não encontrado nesta tarefa.');
    }
    item.checked = checked;
    return this.checklistItemsRepo.save(item);
  }

  async removeChecklistItem(householdId: string, taskId: string, itemId: string): Promise<void> {
    await this.findChecklistTaskOrThrow(householdId, taskId);
    const item = await this.checklistItemsRepo.findOne({ where: { id: itemId, task: { id: taskId } } });
    if (!item) {
      throw new NotFoundException('Item não encontrado nesta tarefa.');
    }
    await this.checklistItemsRepo.remove(item);
  }

  private async findChecklistTaskOrThrow(householdId: string, taskId: string): Promise<Task> {
    const task = await this.tasksRepo.findOne({ where: { id: taskId, household: { id: householdId } } });
    if (!task) {
      throw new NotFoundException('Tarefa não encontrada nesta casa.');
    }
    if (task.type !== TaskType.CHECKLIST) {
      throw new BadRequestException('Esta tarefa não é do tipo checklist.');
    }
    return task;
  }

  async complete(householdId: string, taskId: string, completedBy: User): Promise<TaskInstance> {
    const task = await this.tasksRepo.findOne({
      where: { id: taskId, household: { id: householdId } },
      relations: ['checklistItems'],
    });
    if (!task) {
      throw new NotFoundException('Tarefa não encontrada nesta casa.');
    }

    const instance = await this.instancesRepo.findOne({
      where: { task: { id: taskId }, status: TaskInstanceStatus.PENDING },
      order: { dueAt: 'ASC' },
      relations: ['task'],
    });
    if (!instance) {
      throw new BadRequestException('Não há ocorrência pendente para esta tarefa.');
    }

    instance.status = TaskInstanceStatus.DONE;
    instance.completedBy = completedBy;
    instance.completedAt = new Date();
    await this.instancesRepo.save(instance);

    const rules = await this.scoringService.getOrCreateGroupRules(householdId);

    // Seção 5: no prazo vale os pontos base cheios; concluída com atraso mas
    // antes de expirar (dentro da margem de tolerância, antes do job de
    // atraso marcar como "late") vale a fração configurada pelo grupo.
    const isLate = instance.completedAt.getTime() > instance.dueAt.getTime();
    const timingRatio = isLate ? rules.lateCompletionRatio : 1;

    // Checklist concluída parcialmente vale proporcional ao que foi marcado
    // (seção 5). Uma checklist sem nenhum item ainda (ninguém adicionou nada)
    // conta como 100% — não é culpa de quem concluiu.
    let achievementRatio = 1;
    let partial = false;
    if (task.type === TaskType.CHECKLIST && task.checklistItems.length > 0) {
      const checkedCount = task.checklistItems.filter((i) => i.checked).length;
      achievementRatio = checkedCount / task.checklistItems.length;
      partial = achievementRatio < 1;
    }

    const points = Math.round(task.basePoints * timingRatio * achievementRatio);
    const reasonParts = [isLate ? 'Tarefa concluída com atraso' : 'Tarefa concluída', partial ? 'parcial' : null]
      .filter(Boolean)
      .join(' ');
    const reason = `${reasonParts}: ${task.title}`;

    await this.scoringService.registerGain({ householdId, user: completedBy, points, reason, taskInstance: instance });

    await this.resolveHelpRequestOnCompletion(householdId, instance, task.title, task.basePoints, rules.helpBonusRatio);

    return instance;
  }

  // Se alguém aceitou ajudar, ganha um bônus por ter topado ajudar (seção 5).
  // Se havia um pedido em aberto sem ninguém ter aceitado, ele expira sem
  // gerar penalidade nenhuma (seção 5: "pedir ajuda e ninguém aceitar" não pune).
  private async resolveHelpRequestOnCompletion(
    householdId: string,
    instance: TaskInstance,
    taskTitle: string,
    basePoints: number,
    helpBonusRatio: number,
  ): Promise<void> {
    const helpRequest = await this.helpRequestsService.findActiveForInstance(instance.id);
    if (!helpRequest) {
      return;
    }

    if (helpRequest.status === HelpRequestStatus.ACCEPTED && helpRequest.acceptedBy) {
      await this.helpRequestsService.markDone(helpRequest.id);
      // Vinculada à mesma taskInstance da conclusão, para entrar no relatório
      // por categoria (que faz inner join em taskInstance -> task.category).
      await this.scoringService.registerGain({
        householdId,
        user: helpRequest.acceptedBy,
        points: Math.round(basePoints * helpBonusRatio),
        reason: `Ajuda na tarefa: ${taskTitle}`,
        taskInstance: instance,
      });
      return;
    }

    if (helpRequest.status === HelpRequestStatus.OPEN) {
      await this.helpRequestsService.expire(helpRequest.id);
    }
  }
}
