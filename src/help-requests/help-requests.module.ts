import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HelpRequest } from './entities/help-request.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { HelpRequestsService } from './help-requests.service';
import { HelpRequestsController } from './help-requests.controller';
import { HouseholdsModule } from '../households/households.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TypeOrmModule.forFeature([HelpRequest, TaskInstance, HouseholdMember]), HouseholdsModule, NotificationsModule],
  providers: [HelpRequestsService],
  controllers: [HelpRequestsController],
  exports: [HelpRequestsService],
})
export class HelpRequestsModule {}
