import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Household } from '../../households/entities/household.entity';

export enum NotificationType {
  HELP_REQUESTED = 'help_requested',
  HELP_ACCEPTED = 'help_accepted',
  HELP_EXPIRED = 'help_expired',
  PENALTY_APPLIED = 'penalty_applied',
  CONTEST_RESOLVED = 'contest_resolved',
}

// Canal reservado para push/e-mail (seção 8: "push web e e-mail transacional
// cobrem o MVP") — só "in_app" está implementado nesta entrega.
export enum NotificationChannel {
  IN_APP = 'in_app',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({ length: 240 })
  content: string;

  @Column({ type: 'enum', enum: NotificationChannel, default: NotificationChannel.IN_APP })
  channel: NotificationChannel;

  @Column({ default: false })
  read: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
