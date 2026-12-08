import { Module } from '@nestjs/common';
import { CodeTasksController } from './code-tasks.controller';
import { CodeTasksService } from './code-tasks.service';

@Module({
  controllers: [CodeTasksController],
  providers: [CodeTasksService],
  exports: [CodeTasksService],
})
export class CodeTasksModule {}
