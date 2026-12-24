import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { HouseholdMember } from '../households/entities/household-member.entity';
import { AddChecklistItemDto } from './dto/add-checklist-item.dto';
import { ToggleChecklistItemDto } from './dto/toggle-checklist-item.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdMemberGuard } from '../common/guards/household-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('households/:householdId/tasks')
@UseGuards(JwtAuthGuard, HouseholdMemberGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Param('householdId') householdId: string, @CurrentUser() user: User, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(householdId, user, dto);
  }

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.tasksService.listByHousehold(householdId);
  }

  @Patch(':taskId')
  update(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @Req() request: { householdMembership: HouseholdMember },
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(householdId, taskId, request.householdMembership, dto);
  }

  @Post(':taskId/complete')
  complete(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: User,
  ) {
    return this.tasksService.complete(householdId, taskId, user);
  }

  @Post(':taskId/checklist-items')
  addChecklistItem(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: User,
    @Body() dto: AddChecklistItemDto,
  ) {
    return this.tasksService.addChecklistItem(householdId, taskId, user, dto.text);
  }

  @Patch(':taskId/checklist-items/:itemId')
  toggleChecklistItem(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @Param('itemId') itemId: string,
    @Body() dto: ToggleChecklistItemDto,
  ) {
    return this.tasksService.toggleChecklistItem(householdId, taskId, itemId, dto.checked);
  }

  @Delete(':taskId/checklist-items/:itemId')
  removeChecklistItem(
    @Param('householdId') householdId: string,
    @Param('taskId') taskId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.tasksService.removeChecklistItem(householdId, taskId, itemId);
  }
}
