import { Controller, Get } from '@nestjs/common';
import { CodeTasksService } from './code-tasks/code-tasks.service';
import { DatabaseService } from './database/database.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly codeTasks: CodeTasksService,
  ) {}

  @Get()
  getHealth() {
    const map = this.codeTasks.getTopicMap();
    return {
      status: 'ok',
      service: 'lemon-code-api',
      dbConnected: this.db.isAvailable,
      dbError: this.db.errorReason,
      clustersCount: map.clusters.length,
      topicsCount: map.topics.length,
      tasksCount: map.tasks.length,
      timestamp: new Date().toISOString(),
    };
  }
}
