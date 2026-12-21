import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { Household } from '../households/entities/household.entity';
import { CreateRoomDto } from './dto/create-room.dto';

@Injectable()
export class RoomsService {
  constructor(@InjectRepository(Room) private readonly roomsRepo: Repository<Room>) {}

  create(householdId: string, dto: CreateRoomDto): Promise<Room> {
    const room = this.roomsRepo.create({
      household: { id: householdId } as Household,
      name: dto.name,
      emoji: dto.emoji ?? '🏠',
    });
    return this.roomsRepo.save(room);
  }

  listByHousehold(householdId: string): Promise<Room[]> {
    return this.roomsRepo.find({ where: { household: { id: householdId } }, order: { createdAt: 'ASC' } });
  }

  async remove(householdId: string, roomId: string): Promise<void> {
    const room = await this.roomsRepo.findOne({ where: { id: roomId, household: { id: householdId } } });
    if (!room) {
      throw new NotFoundException('Cômodo não encontrado neste household.');
    }
    // Tarefas ligadas a este cômodo ficam sem cômodo (Task.room é opcional,
    // onDelete: SET NULL na FK) — apagar um cômodo não apaga tarefas.
    await this.roomsRepo.remove(room);
  }
}
