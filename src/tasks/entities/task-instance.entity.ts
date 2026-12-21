import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Task } from './task.entity';
import { User } from '../../users/entities/user.entity';

export enum TaskInstanceStatus {
  PENDING = 'pending',
  DONE = 'done',
  LATE = 'late',
}

@Entity('task_instances')
export class TaskInstance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Task, (task) => task.instances, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @Column({ name: 'due_at', type: 'datetime' })
  dueAt: Date;

  @Column({ type: 'enum', enum: TaskInstanceStatus, default: TaskInstanceStatus.PENDING })
  status: TaskInstanceStatus;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'completed_by' })
  completedBy: User | null;

  @Column({ name: 'completed_at', type: 'datetime', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
