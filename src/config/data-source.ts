import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Household } from '../households/entities/household.entity';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { Task } from '../tasks/entities/task.entity';
import { ChecklistItem } from '../tasks/entities/checklist-item.entity';
import { TaskInstance } from '../tasks/entities/task-instance.entity';
import { ScoreEntry } from '../scoring/entities/score-entry.entity';
import { GroupRules } from '../scoring/entities/group-rules.entity';
import { HelpRequest } from '../help-requests/entities/help-request.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Room } from '../rooms/entities/room.entity';
import { PushSubscription } from '../push/entities/push-subscription.entity';

// Usado pela CLI do TypeORM para gerar/rodar migrations (npm run migration:*).
export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME ?? 'homescore',
  password: process.env.DB_PASSWORD ?? 'homescore',
  database: process.env.DB_DATABASE ?? 'homescore',
  timezone: 'Z',
  entities: [User, Household, HouseholdMember, Task, TaskInstance, ChecklistItem, ScoreEntry, GroupRules, HelpRequest, Notification, Room, PushSubscription],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
