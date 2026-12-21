import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Household } from '../../households/entities/household.entity';
import { User } from '../../users/entities/user.entity';
import { Room } from '../../rooms/entities/room.entity';
import { TaskInstance } from './task-instance.entity';
import { ChecklistItem } from './checklist-item.entity';

// Categorias sugeridas na seção 3 do documento de concepção.
export enum TaskCategory {
  LIMPEZA = 'limpeza',
  COZINHA = 'cozinha',
  COMPRAS = 'compras',
  LAVANDERIA = 'lavanderia',
  MANUTENCAO = 'manutencao',
  CONTAS = 'contas',
  PETS = 'pets',
  RECADOS_EXTERNOS = 'recados_externos',
}

export enum TaskType {
  SIMPLE = 'simple',
  CHECKLIST = 'checklist',
}

export enum TaskRecurrence {
  ONCE = 'once',
  DAILY = 'daily',
  WEEKLY = 'weekly',
}

export enum TaskAssignmentType {
  FIXED = 'fixed',
  ROTATING = 'rotating',
  FREE = 'free',
}

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Household, (household) => household.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  @Column({ length: 160 })
  title: string;

  @Column({ type: 'enum', enum: TaskCategory })
  category: TaskCategory;

  @Column({ type: 'enum', enum: TaskType, default: TaskType.SIMPLE })
  type: TaskType;

  @Column({ name: 'base_points', type: 'int' })
  basePoints: number;

  @Column({ type: 'enum', enum: TaskRecurrence, default: TaskRecurrence.ONCE })
  recurrence: TaskRecurrence;

  @Column({ name: 'assignment_type', type: 'enum', enum: TaskAssignmentType, default: TaskAssignmentType.FREE })
  assignmentType: TaskAssignmentType;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_user_id' })
  assignedUser: User | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy: User | null;

  // Onde a tarefa acontece — opcional e definido livremente pelo household,
  // ortogonal à categoria (categoria = "que tipo de tarefa", cômodo = "onde").
  @ManyToOne(() => Room, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'room_id' })
  room: Room | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => TaskInstance, (instance) => instance.task)
  instances: TaskInstance[];

  @OneToMany(() => ChecklistItem, (item) => item.task)
  checklistItems: ChecklistItem[];
}
