import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as webpush from 'web-push';
import { PushSubscription } from './entities/push-subscription.entity';
import { User } from '../users/entities/user.entity';
import { SubscribePushDto } from './dto/subscribe-push.dto';

@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private enabled = false;

  constructor(
    @InjectRepository(PushSubscription) private readonly subsRepo: Repository<PushSubscription>,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY');
    const subject = this.configService.get<string>('VAPID_SUBJECT');

    if (!publicKey || !privateKey || !subject) {
      this.logger.warn('VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY/VAPID_SUBJECT ausentes — push notifications desativadas.');
      return;
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);
    this.enabled = true;
  }

  getPublicKey(): string | null {
    return this.configService.get<string>('VAPID_PUBLIC_KEY') ?? null;
  }

  async subscribe(user: User, dto: SubscribePushDto): Promise<void> {
    const existing = await this.subsRepo.findOne({ where: { endpoint: dto.endpoint } });
    if (existing) {
      existing.user = user;
      existing.p256dh = dto.keys.p256dh;
      existing.auth = dto.keys.auth;
      await this.subsRepo.save(existing);
      return;
    }

    const subscription = this.subsRepo.create({
      user,
      endpoint: dto.endpoint,
      p256dh: dto.keys.p256dh,
      auth: dto.keys.auth,
    });
    await this.subsRepo.save(subscription);
  }

  async unsubscribe(userId: string, endpoint: string): Promise<void> {
    await this.subsRepo.delete({ endpoint, user: { id: userId } });
  }

  // Chamado pelo NotificationsService sempre que uma notificação in-app é
  // criada — manda também um push real para cada dispositivo inscrito do
  // destinatário. Falhas em uma inscrição (ex.: expirada) nunca derrubam a
  // notificação in-app, que já foi salva antes disso.
  async sendToUser(userId: string, payload: { title: string; body: string }): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const subscriptions = await this.subsRepo.find({ where: { user: { id: userId } } });
    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify(payload),
          );
        } catch (err) {
          const statusCode = (err as { statusCode?: number }).statusCode;
          if (statusCode === 404 || statusCode === 410) {
            // Inscrição expirada/revogada pelo navegador — limpa em vez de tentar de novo pra sempre.
            await this.subsRepo.delete({ id: sub.id });
          } else {
            this.logger.warn(`Falha ao enviar push para ${sub.id}: ${(err as Error).message}`);
          }
        }
      }),
    );
  }
}
