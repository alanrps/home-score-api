import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { TaskInstance } from '../../tasks/entities/task-instance.entity';
import { User } from '../../users/entities/user.entity';

export enum HelpRequestStatus {
  OPEN = 'open',
  ACCEPTED = 'accepted',
  DONE = 'done',
  EXPIRED = 'expired',
}

@Entity('help_requests')
export class HelpRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => TaskInstance, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_instance_id' })
  taskInstance: TaskInstance;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column({ type: 'enum', enum: HelpRequestStatus, default: HelpRequestStatus.OPEN })
  status: HelpRequestStatus;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'accepted_by' })
  acceptedBy: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'resolved_at', type: 'datetime', nullable: true })
  resolvedAt: Date | null;
}
