import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { HouseholdsService } from './households.service';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { JoinHouseholdDto } from './dto/join-household.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('households')
@UseGuards(JwtAuthGuard)
export class HouseholdsController {
  constructor(private readonly householdsService: HouseholdsService) {}

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateHouseholdDto) {
    return this.householdsService.create(user, dto);
  }

  @Get()
  listMine(@CurrentUser() user: User) {
    return this.householdsService.listForUser(user.id);
  }

  @Post('join')
  join(@CurrentUser() user: User, @Body() dto: JoinHouseholdDto) {
    return this.householdsService.join(user, dto.inviteCode);
  }

  @UseGuards(HouseholdMemberGuard)
  @Get(':householdId')
  findOne(@Param('householdId') householdId: string) {
    return this.householdsService.findByIdOrThrow(householdId);
  }

  @UseGuards(HouseholdMemberGuard)
  @Get(':householdId/members')
  listMembers(@Param('householdId') householdId: string) {
    return this.householdsService.listMembers(householdId);
  }
}
