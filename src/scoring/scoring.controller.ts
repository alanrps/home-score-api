import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ScoringService } from './scoring.service';
import { HouseholdsService } from '../households/households.service';
import { UpdateGroupRulesDto } from './dto/update-group-rules.dto';
import { ResolveContestDto } from './dto/resolve-contest.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';
import { HouseholdOwnerGuard } from '../common/guards/household-owner.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('households/:householdId')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class ScoringController {
  constructor(
    private readonly scoringService: ScoringService,
    private readonly householdsService: HouseholdsService,
  ) {}

  @Get('score')
  async leaderboards(@Param('householdId') householdId: string) {
    const household = await this.householdsService.findByIdOrThrow(householdId);
    return this.scoringService.leaderboards(householdId, household.timezone);
  }

  @Get('score/entries')
  listEntries(@Param('householdId') householdId: string) {
    return this.scoringService.listEntries(householdId);
  }

  @Get('rules')
  getRules(@Param('householdId') householdId: string) {
    return this.scoringService.getOrCreateGroupRules(householdId);
  }

  @UseGuards(HouseholdOwnerGuard)
  @Patch('rules')
  updateRules(@Param('householdId') householdId: string, @Body() dto: UpdateGroupRulesDto) {
    return this.scoringService.updateGroupRules(householdId, dto);
  }

  @Post('score/:entryId/contest')
  contest(@Param('entryId') entryId: string, @CurrentUser() user: User) {
    return this.scoringService.contest(entryId, user);
  }

  @UseGuards(HouseholdOwnerGuard)
  @Patch('score/:entryId')
  resolveContest(@Param('entryId') entryId: string, @Body() dto: ResolveContestDto) {
    return this.scoringService.resolveContest(entryId, dto.decision);
  }
}
