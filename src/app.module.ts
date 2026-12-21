import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/entities/user.entity';
import { Household } from './households/entities/household.entity';
import { HouseholdMember } from './households/entities/household-member.entity';
import { Task } from './tasks/entities/task.entity';
import { ChecklistItem } from './tasks/entities/checklist-item.entity';
import { TaskInstance } from './tasks/entities/task-instance.entity';
import { ScoreEntry } from './scoring/entities/score-entry.entity';
import { GroupRules } from './scoring/entities/group-rules.entity';
import { HelpRequest } from './help-requests/entities/help-request.entity';
import { Notification } from './notifications/entities/notification.entity';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HouseholdsModule } from './households/households.module';
import { TasksModule } from './tasks/tasks.module';
import { ScoringModule } from './scoring/scoring.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { HelpRequestsModule } from './help-requests/help-requests.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { ExportModule } from './export/export.module';
import { Room } from './rooms/entities/room.entity';
import { RoomsModule } from './rooms/rooms.module';
import { PushSubscription } from './push/entities/push-subscription.entity';
import { PushModule } from './push/push.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USERNAME', 'homescore'),
        password: config.get<string>('DB_PASSWORD', 'homescore'),
        database: config.get<string>('DB_DATABASE', 'homescore'),
        // Sem isso, o driver mysql2 grava/lê DATETIME usando o fuso local do
        // processo Node, deslocando dueAt/createdAt em relação ao UTC real
        // (bug encontrado ao testar a checagem automática de atraso da Fase 2).
        timezone: 'Z',
        entities: [User, Household, HouseholdMember, Task, TaskInstance, ChecklistItem, ScoreEntry, GroupRules, HelpRequest, Notification, Room, PushSubscription],
        // Só para desenvolvimento — em produção o schema deve vir de migrations (npm run migration:run).
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
      }),
    }),
    AuthModule,
    UsersModule,
    HouseholdsModule,
    TasksModule,
    ScoringModule,
    SchedulerModule,
    HelpRequestsModule,
    NotificationsModule,
    ReportsModule,
    ExportModule,
    RoomsModule,
    PushModule,
  ],
})
export class AppModule {}
