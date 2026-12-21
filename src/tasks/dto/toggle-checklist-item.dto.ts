import { IsBoolean } from 'class-validator';

export class ToggleChecklistItemDto {
  @IsBoolean()
  checked: boolean;
}
