import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScoreEntry } from '../scoring/entities/score-entry.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { HelpRequest } from '../help-requests/entities/help-request.entity';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { HouseholdsModule } from '../households/households.module';

@Module({
  imports: [TypeOrmModule.forFeature([ScoreEntry, TaskInstance, HelpRequest]), HouseholdsModule],
  providers: [ReportsService],
  controllers: [ReportsController],
})
export class ReportsModule {}
