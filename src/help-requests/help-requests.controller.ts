import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { HelpRequestsService } from './help-requests.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('households/:householdId')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class HelpRequestsController {
  constructor(private readonly helpRequestsService: HelpRequestsService) {}

  @Post('tasks/:taskId/help')
  create(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: User,
  ) {
    return this.helpRequestsService.create(householdId, taskId, user);
  }

  @Get('help-requests')
  list(@Param('householdId') householdId: string) {
    return this.helpRequestsService.listByHousehold(householdId);
  }

  @Post('help-requests/:helpRequestId/accept')
  accept(
    @Param('householdId') householdId: string,
    @Param('helpRequestId') helpRequestId: string,
    @CurrentUser() user: User,
  ) {
    return this.helpRequestsService.accept(householdId, helpRequestId, user);
  }
}
