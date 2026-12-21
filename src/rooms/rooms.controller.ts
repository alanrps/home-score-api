import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';

@Controller('households/:householdId/rooms')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  create(@Param('householdId') householdId: string, @Body() dto: CreateRoomDto) {
    return this.roomsService.create(householdId, dto);
  }

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.roomsService.listByHousehold(householdId);
  }

  @Delete(':roomId')
  remove(@Param('householdId') householdId: string, @Param('roomId') roomId: string) {
    return this.roomsService.remove(householdId, roomId);
  }
}
