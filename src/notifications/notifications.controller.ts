import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('households/:householdId/notifications')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@Param('householdId') householdId: string, @CurrentUser() user: User) {
    return this.notificationsService.listForUser(householdId, user.id);
  }

  @Patch(':notificationId/read')
  markRead(@Param('notificationId') notificationId: string, @CurrentUser() user: User) {
    return this.notificationsService.markRead(notificationId, user);
  }
}
