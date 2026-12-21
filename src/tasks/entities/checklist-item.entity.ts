import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Task } from './task.entity';
import { User } from '../../users/entities/user.entity';

// Item de uma tarefa do tipo "checklist" (seção 3/4 do documento de
// concepção) — ex.: "leite", "detergente" numa tarefa "Mercado". Qualquer
// morador do household pode adicionar/marcar/remover itens.
@Entity('checklist_items')
export class ChecklistItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Task, (task) => task.checklistItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @Column({ length: 120 })
  text: string;

  @Column({ default: false })
  checked: boolean;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'added_by' })
  addedBy: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
