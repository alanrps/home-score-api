import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';

// Transparência é um princípio central do produto (seção 1): qualquer
// membro pode ver o relatório de qualquer outro membro do mesmo household.
@Controller('households/:householdId/members/:userId/report')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  get(@Param('householdId') householdId: string, @Param('userId') userId: string) {
    return this.reportsService.buildMemberReport(householdId, userId);
  }
}
