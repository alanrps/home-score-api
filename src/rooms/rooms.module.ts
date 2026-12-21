import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from './entities/room.entity';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { HouseholdsModule } from '../households/households.module';

@Module({
  imports: [TypeOrmModule.forFeature([Room]), HouseholdsModule],
  providers: [RoomsService],
  controllers: [RoomsController],
  exports: [TypeOrmModule],
})
export class RoomsModule {}
