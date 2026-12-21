import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { HouseholdMember } from './household-member.entity';
import { Task } from '../../tasks/entities/task.entity';

@Entity('households')
export class Household {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 60, default: 'America/Sao_Paulo' })
  timezone: string;

  // Código curto usado no fluxo de convite (seção 7: entrada por convite, não busca pública).
  @Column({ name: 'invite_code', length: 12, unique: true })
  inviteCode: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => HouseholdMember, (member) => member.household)
  members: HouseholdMember[];

  @OneToMany(() => Task, (task) => task.household)
  tasks: Task[];
}
