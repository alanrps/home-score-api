import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { HouseholdsService } from './households.service';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { JoinHouseholdDto } from './dto/join-household.dto';
import { UpdateHouseholdDto } from './dto/update-household.dto';
import { HouseholdOwnerGuard } from '../common/guards/household-owner.guard';
import { HouseholdMember } from './entities/household-member.entity';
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

  @UseGuards(HouseholdMemberGuard, HouseholdOwnerGuard)
  @Patch(':householdId')
  rename(@Param('householdId') householdId: string, @Body() dto: UpdateHouseholdDto) {
    return this.householdsService.rename(householdId, dto.name);
  }

  @UseGuards(HouseholdMemberGuard, HouseholdOwnerGuard)
  @Delete(':householdId')
  remove(@Param('householdId') householdId: string) {
    return this.householdsService.remove(householdId);
  }

  // Sair da casa (o próprio usuário) ou remover um membro (dono).
  @UseGuards(HouseholdMemberGuard)
  @Delete(':householdId/members/:userId')
  removeMember(
    @Param('householdId') householdId: string,
    @Param('userId') userId: string,
    @Req() request: { householdMembership: HouseholdMember },
  ) {
    return this.householdsService.removeMember(householdId, userId, request.householdMembership);
  }

  @UseGuards(HouseholdMemberGuard)
  @Get(':householdId/members')
  listMembers(@Param('householdId') householdId: string) {
    return this.householdsService.listMembers(householdId);
  }
}
