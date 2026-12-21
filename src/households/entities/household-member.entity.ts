import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Household } from './household.entity';
import { User } from '../../users/entities/user.entity';

export enum HouseholdRole {
  OWNER = 'owner',
  MEMBER = 'member',
}

@Entity('household_members')
@Unique(['household', 'user'])
export class HouseholdMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Household, (household) => household.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household: Household;

  @ManyToOne(() => User, (user) => user.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: HouseholdRole, default: HouseholdRole.MEMBER })
  role: HouseholdRole;

  @CreateDateColumn({ name: 'joined_at' })
  joinedAt: Date;
}
