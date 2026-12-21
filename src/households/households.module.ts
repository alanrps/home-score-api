import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Household } from './entities/household.entity';
import { HouseholdMember } from './entities/household-member.entity';
import { HouseholdsService } from './households.service';
import { HouseholdsController } from './households.controller';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Household, HouseholdMember])],
  providers: [HouseholdsService, HouseholdMemberGuard],
  controllers: [HouseholdsController],
  exports: [HouseholdsService, HouseholdMemberGuard, TypeOrmModule],
})
export class HouseholdsModule {}
