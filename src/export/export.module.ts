import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { Task } from '../tasks/entities/task.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { ScoreEntry } from '../scoring/entities/score-entry.entity';
import { HelpRequest } from '../help-requests/entities/help-request.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { ExportService } from './export.service';
import { ExportController } from './export.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, HouseholdMember, Task, TaskInstance, ScoreEntry, HelpRequest, Notification]),
  ],
  providers: [ExportService],
  controllers: [ExportController],
})
export class ExportModule {}
