import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from '../tasks/entities/task.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { SchedulerService } from './scheduler.service';
import { ScoringModule } from '../scoring/scoring.module';
import { HelpRequestsModule } from '../help-requests/help-requests.module';

@Module({
  imports: [TypeOrmModule.forFeature([Task, TaskInstance]), ScoringModule, HelpRequestsModule],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
