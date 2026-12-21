import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';

// Uma inscrição por dispositivo/navegador — não por household, já que o
// mesmo aparelho recebe push de todos os households do usuário.
@Entity('push_subscriptions')
@Unique(['endpoint'])
export class PushSubscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // varchar (não text) de propósito — MySQL não aceita índice único em TEXT
  // sem um prefixo de tamanho, e os endpoints reais de push (FCM/Mozilla)
  // cabem tranquilamente em 512 caracteres.
  @Column({ length: 512 })
  endpoint: string;

  @Column({ name: 'p256dh', length: 255 })
  p256dh: string;

  @Column({ length: 255 })
  auth: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
