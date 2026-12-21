import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { User } from '../users/entities/user.entity';
import { Household } from '../households/entities/household.entity';
import { PushService } from '../push/push.service';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly notificationsRepo: Repository<Notification>,
    private readonly pushService: PushService,
  ) {}

  async notify(params: { householdId: string; user: User; type: NotificationType; content: string }): Promise<Notification> {
    const notification = this.notificationsRepo.create({
      household: { id: params.householdId } as Household,
      user: params.user,
      type: params.type,
      content: params.content,
    });
    const saved = await this.notificationsRepo.save(notification);

    // Push real além da notificação in-app — falha aqui (dispositivo sem
    // inscrição, push desativado, endpoint expirado) nunca derruba a
    // notificação in-app, que já foi salva.
    await this.pushService.sendToUser(params.user.id, { title: 'HomeScore', body: params.content }).catch(() => {});

    return saved;
  }

  async notifyMany(params: { householdId: string; users: User[]; type: NotificationType; content: string }): Promise<void> {
    await Promise.all(
      params.users.map((user) =>
        this.notify({ householdId: params.householdId, user, type: params.type, content: params.content }),
      ),
    );
  }

  async listForUser(householdId: string, userId: string): Promise<Notification[]> {
    return this.notificationsRepo.find({
      where: { household: { id: householdId }, user: { id: userId } },
      order: { createdAt: 'DESC' },
    });
  }

  async markRead(notificationId: string, requester: User): Promise<Notification> {
    const notification = await this.notificationsRepo.findOne({
      where: { id: notificationId },
      relations: ['user'],
    });
    if (!notification) {
      throw new NotFoundException('Notificação não encontrada.');
    }
    if (notification.user.id !== requester.id) {
      throw new ForbiddenException('Você só pode marcar como lida a sua própria notificação.');
    }
    notification.read = true;
    return this.notificationsRepo.save(notification);
  }
}
