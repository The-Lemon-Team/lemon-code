import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CsCourseService } from './cs-course.service';
import { CoursePlanStatus } from './cs-course.types';

@Controller('cs-course')
export class CsCourseController {
  constructor(private readonly service: CsCourseService) {}

  @Get()
  getCourse() {
    return this.service.getCourse();
  }

  @Patch('topics/:id/plan')
  updateTopicPlan(
    @Param('id') id: string,
    @Body() body: { planStatus: CoursePlanStatus; assignedNote?: string; targetDate?: string | null },
  ) {
    return this.service.updateTopicPlan(id, body);
  }

  @Post('topics/:id/theory-complete')
  setTheoryCompleted(@Param('id') id: string, @Body() body: { completed: boolean }) {
    return this.service.setTheoryCompleted(id, Boolean(body?.completed));
  }

  @Post('topics/:id/quiz-submit')
  submitQuiz(@Param('id') id: string, @Body() body: { answers: Record<string, number> }) {
    return this.service.submitQuiz(id, body?.answers || {});
  }

  @Post('run')
  runTests(@Body() body?: { moduleId?: string; topicId?: string }) {
    return this.service.runTests(body);
  }
}
