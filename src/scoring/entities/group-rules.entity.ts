import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Household } from '../../households/entities/household.entity';

// Uma regra por household (seção 3: Household.regras de pontuação; seção 5:
// "cada grupo deveria poder ajustar os valores dentro de limites
// configuráveis"). A margem de tolerância (2h) é fixa para todo o sistema —
// não é um campo configurável aqui de propósito.
@Entity('group_rules')
export class GroupRules {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  // Desconto aplicado quando uma tarefa passa da margem de tolerância sem ser concluída.
  @Column({ name: 'penalty_points', type: 'int', default: 10 })
  penaltyPoints: number;

  // Fração dos pontos base dada quando a tarefa é concluída com atraso, mas
  // antes de expirar (seção 5: "concluída com atraso, mas antes de expirar
  // → metade dos pontos base"). 0.5 = metade.
  @Column({ name: 'late_completion_ratio', type: 'float', default: 0.5 })
  lateCompletionRatio: number;

  // Fração dos pontos base dada como bônus a quem aceitou ajudar (seção 5:
  // "ajudar outro morador → bônus fixo ou % dos pontos da tarefa ajudada").
  @Column({ name: 'help_bonus_ratio', type: 'float', default: 0.5 })
  helpBonusRatio: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
