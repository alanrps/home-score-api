import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Household } from '../../households/entities/household.entity';
import { User } from '../../users/entities/user.entity';
import { TaskInstance } from '../../tasks/entities/task-instance.entity';

export enum ScoreEntryType {
  GAIN = 'gain',
  PENALTY = 'penalty',
}

export enum ScoreEntryStatus {
  APPLIED = 'applied',
  CONTESTED = 'contested',
  REVERTED = 'reverted',
}

@Entity('score_entries')
export class ScoreEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: ScoreEntryType })
  type: ScoreEntryType;

  // Valor sempre positivo; o sinal na pontuação total vem do `type` (gain soma, penalty subtrai).
  @Column({ type: 'int' })
  points: number;

  @Column({ length: 200 })
  reason: string;

  @ManyToOne(() => TaskInstance, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'task_instance_id' })
  taskInstance: TaskInstance | null;

  @Column({ type: 'enum', enum: ScoreEntryStatus, default: ScoreEntryStatus.APPLIED })
  status: ScoreEntryStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
