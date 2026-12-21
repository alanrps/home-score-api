import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScoreEntry } from './entities/score-entry.entity';
import { GroupRules } from './entities/group-rules.entity';
import { ScoringService } from './scoring.service';
import { ScoringController } from './scoring.controller';
import { HouseholdsModule } from '../households/households.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TypeOrmModule.forFeature([ScoreEntry, GroupRules]), HouseholdsModule, NotificationsModule],
  providers: [ScoringService],
  controllers: [ScoringController],
  exports: [ScoringService, TypeOrmModule],
})
export class ScoringModule {}
