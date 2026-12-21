import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Household } from '../../households/entities/household.entity';

// Cômodo cadastrado livremente por household — diferente de Task.category
// (fixa, "que tipo de tarefa"), Room é "onde" e é definida pelos próprios
// moradores (ex.: "Cozinha", "Quarto do fundo", "Varanda").
@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  @Column({ length: 60 })
  name: string;

  @Column({ length: 8, default: '🏠' })
  emoji: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
