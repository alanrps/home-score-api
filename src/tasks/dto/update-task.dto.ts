import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { TaskCategory, TaskRecurrence } from '../entities/task.entity';

// Campo ausente = não muda. Só responsável e cômodo aceitam null (desvincular);
// o tipo da tarefa não é editável, por causa dos itens de checklist.
const present = (_: unknown, value: unknown) => value !== undefined;

export class UpdateTaskDto {
  @ValidateIf(present)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ValidateIf(present)
  @IsEnum(TaskCategory)
  category?: TaskCategory;

  @ValidateIf(present)
  @IsInt()
  @Min(1)
  @Max(50)
  basePoints?: number;

  @ValidateIf(present)
  @IsEnum(TaskRecurrence)
  recurrence?: TaskRecurrence;

  @IsOptional()
  @IsUUID()
  assignedUserId?: string | null;

  @IsOptional()
  @IsUUID()
  roomId?: string | null;

  // Novo prazo da ocorrência pendente.
  @ValidateIf(present)
  @IsDateString()
  dueAt?: string;
}
