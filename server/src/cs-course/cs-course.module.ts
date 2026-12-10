import { Module } from '@nestjs/common';
import { CsCourseController } from './cs-course.controller';
import { CsCourseService } from './cs-course.service';

@Module({
  controllers: [CsCourseController],
  providers: [CsCourseService],
  exports: [CsCourseService],
})
export class CsCourseModule {}
