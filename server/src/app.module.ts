import { Module } from '@nestjs/common';
import { CodeTasksModule } from './code-tasks/code-tasks.module';
import { CsCourseModule } from './cs-course/cs-course.module';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';

@Module({
  imports: [DatabaseModule, CodeTasksModule, CsCourseModule],
  controllers: [HealthController],
})
export class AppModule {}
