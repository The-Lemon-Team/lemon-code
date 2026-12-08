import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CodeTasksService } from './code-tasks.service';
import { FocusStatus } from './code-tasks.types';

@Controller('code-tasks')
export class CodeTasksController {
  constructor(private readonly service: CodeTasksService) {}

  @Get('topic-map')
  getTopicMap(@Query('repoId') repoId?: string) {
    return this.service.getTopicMap(repoId);
  }

  @Get('repos')
  listRepos() {
    return this.service.listRepos();
  }

  @Post('repos')
  registerRepo(@Body() dto: { localPath: string; name?: string; defaultTags?: string[] }) {
    return this.service.registerRepo(dto);
  }

  @Delete('repos/:id')
  @HttpCode(204)
  unregisterRepo(@Param('id') id: string) {
    return this.service.unregisterRepo(id);
  }

  @Post('repos/:id/sync')
  syncRepo(@Param('id') id: string) {
    return this.service.syncRepo(id);
  }

  @Post('repos/:id/results')
  pushResults(@Param('id') id: string, @Body() payload: any) {
    return this.service.pushResults(id, payload);
  }

  @Post('repos/:id/run')
  runTests(
    @Param('id') id: string,
    @Body() body?: { clusterId?: string; filter?: string },
  ) {
    return this.service.runTests(id, body);
  }

  @Patch('tasks/:id/focus')
  setTaskFocus(@Param('id') id: string, @Body() body: { focusStatus: FocusStatus }) {
    return this.service.setTaskFocus(id, body.focusStatus);
  }

  @Get('tasks/:id/events')
  getTaskEvents(@Param('id') id: string) {
    return this.service.getTaskEvents(id);
  }

  @Post('tasks/:id/events')
  appendTaskEvent(
    @Param('id') id: string,
    @Body() body: { source?: string; eventType: string; payload?: Record<string, unknown> },
  ) {
    return this.service.appendTaskEvent(id, body);
  }
}
