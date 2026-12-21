import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { TaskInstance } from './entities/task-instance.entity';
import { ChecklistItem } from './entities/checklist-item.entity';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { HouseholdsModule } from '../households/households.module';
import { ScoringModule } from '../scoring/scoring.module';
import { HelpRequestsModule } from '../help-requests/help-requests.module';

@Module({
  imports: [TypeOrmModule.forFeature([Task, TaskInstance, ChecklistItem]), HouseholdsModule, ScoringModule, HelpRequestsModule],
  providers: [TasksService],
  controllers: [TasksController],
})
export class TasksModule {}
