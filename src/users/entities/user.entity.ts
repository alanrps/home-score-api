import { Exclude } from 'class-transformer';
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { HouseholdMember } from '../../households/entities/household-member.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 190, unique: true })
  email: string;

  // Nunca deve sair em resposta de API — excluído na serialização (ClassSerializerInterceptor em main.ts).
  @Exclude()
  @Column({ name: 'password_hash' })
  passwordHash: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => HouseholdMember, (member) => member.user)
  memberships: HouseholdMember[];
}
