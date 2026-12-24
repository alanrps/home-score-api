import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';
import { TaskAssignmentType, TaskCategory, TaskRecurrence, TaskType } from '../entities/task.entity';

export class CreateTaskDto {
  @IsString()
  @MinLength(2)
  title: string;

  @IsEnum(TaskCategory)
  category: TaskCategory;

  @IsOptional()
  @IsEnum(TaskType)
  type?: TaskType;

  @IsInt()
  @Min(1)
  @Max(10)
  basePoints: number;

  @IsOptional()
  @IsEnum(TaskRecurrence)
  recurrence?: TaskRecurrence;

  @IsOptional()
  @IsEnum(TaskAssignmentType)
  assignmentType?: TaskAssignmentType;

  @IsOptional()
  @IsUUID()
  assignedUserId?: string;

  @IsOptional()
  @IsUUID()
  roomId?: string;

  // Prazo da primeira ocorrência da tarefa.
  @IsDateString()
  dueAt: string;
}
