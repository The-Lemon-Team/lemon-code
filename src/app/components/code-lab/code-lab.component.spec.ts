import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { TopicMapPayload } from '../../core/models/code-lab.models';
import { CodeLabService } from '../../core/services/code-lab.service';
import { CodeLabComponent } from './code-lab.component';

describe('CodeLabComponent & CodeLabService', () => {
  let httpMock: HttpTestingController;
  let codeLab: CodeLabService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CodeLabComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    codeLab = TestBed.inject(CodeLabService);
  });

  afterEach(() => {
    httpMock.match(() => true).forEach((req) => {
      if (!req.cancelled) {
        req.flush({
          dbConnected: false,
          dbError: null,
          repos: [],
          clusters: [],
          topics: [],
          tasks: [],
          recentRuns: [],
        });
      }
    });
  });

  it('should create CodeLabComponent and render Topic Map header', () => {
    const fixture = TestBed.createComponent(CodeLabComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Lemon Code Lab');
    expect(compiled.textContent).toContain('Roadmap тем');
    expect(compiled.textContent).toContain('Граф знаний');
  });

  it('should compute KPI metrics and filter tasks by status, cluster, and tag', async () => {
    const mockPayload: TopicMapPayload = {
      dbConnected: true,
      dbError: null,
      repos: [
        {
          id: 'repo-lemon-code-js',
          name: 'Lemon Code · JS Topic Map',
          localPath: 'C:/practice',
          defaultTags: ['#js'],
          tasksCount: 3,
          passedCount: 1,
          failedCount: 1,
          stubCount: 1,
          lastSyncAt: null,
          isWatching: true,
        },
      ],
      clusters: [
        {
          id: 'js-core',
          repoId: 'repo-lemon-code-js',
          folderPath: 'clusters/01-js-core',
          order: 1,
          title: 'Фундамент JavaScript',
          subtitle: 'База',
          description: 'Описание кластера JS Core',
          icon: 'javascript',
          color: '#d97706',
          prerequisites: [],
          topicsCount: 3,
          passedCount: 1,
          failedCount: 1,
          stubCount: 1,
          completionPercent: 33,
        },
      ],
      topics: [
        {
          id: 't1',
          repoId: 'repo-lemon-code-js',
          clusterId: 'js-core',
          topicPath: 'js-core.t1',
          folderPath: 'clusters/01-js-core/t1',
          order: 1,
          title: 'Passed Topic',
          summary: 'Summary',
          description: 'Full description',
          keyConcepts: ['Arrays'],
          prerequisites: [],
          difficulty: 'easy',
          tags: ['#unit'],
          source: 'js-practice',
          taskId: 'task-passed',
          status: 'PASSED',
          focusStatus: 'ACTIVE',
          testsTotal: 3,
          testsPassed: 3,
          testsFailed: 0,
          testsSkipped: 0,
        },
      ],
      tasks: [
        {
          id: 'task-passed',
          repoId: 'repo-lemon-code-js',
          repoName: 'Lemon Code',
          clusterId: 'js-core',
          topicId: 't1',
          topicPath: 'js-core.t1',
          folderPath: 'clusters/01-js-core/t1',
          slug: 'passed-task',
          title: 'Passed Task',
          description: 'Desc',
          difficulty: 'easy',
          tags: ['#unit'],
          testSuite: 't1.test.js',
          testSuites: ['t1.test.js'],
          status: 'PASSED',
          focusStatus: 'ACTIVE',
          testsTotal: 3,
          testsPassed: 3,
          testsFailed: 0,
          testsSkipped: 0,
          lastLogs: [],
          order: 1,
        },
        {
          id: 'task-failed',
          repoId: 'repo-lemon-code-js',
          repoName: 'Lemon Code',
          clusterId: 'js-core',
          topicId: 't2',
          topicPath: 'js-core.t2',
          folderPath: 'clusters/01-js-core/t2',
          slug: 'failed-task',
          title: 'Failed Task',
          description: 'Desc',
          difficulty: 'medium',
          tags: ['#e2e'],
          testSuite: 't2.test.js',
          testSuites: ['t2.test.js'],
          status: 'FAILED',
          focusStatus: 'INACTIVE',
          testsTotal: 2,
          testsPassed: 0,
          testsFailed: 2,
          testsSkipped: 0,
          lastLogs: [],
          order: 2,
        },
        {
          id: 'task-stub',
          repoId: 'repo-lemon-code-js',
          repoName: 'Lemon Code',
          clusterId: 'js-core',
          topicId: 't3',
          topicPath: 'js-core.t3',
          folderPath: 'clusters/01-js-core/t3',
          slug: 'stub-task',
          title: 'Stub Task',
          description: 'Desc',
          difficulty: 'hard',
          tags: ['#unit'],
          testSuite: 't3.test.js',
          testSuites: ['t3.test.js'],
          status: 'STUB',
          focusStatus: 'INACTIVE',
          testsTotal: 0,
          testsPassed: 0,
          testsFailed: 0,
          testsSkipped: 0,
          lastLogs: [],
          order: 3,
        },
      ],
      recentRuns: [],
    };

    const refreshPromise = firstValueFrom(codeLab.refreshAll());
    for (const req of httpMock.match(() => true)) {
      if (req.request.url.includes('/code-tasks/topic-map')) {
        req.flush(mockPayload);
      } else {
        req.flush([]);
      }
    }
    await refreshPromise;

    const metrics = await firstValueFrom(codeLab.metrics$);
    expect(metrics).toEqual({
      total: 3,
      active: 1,
      passed: 1,
      failed: 1,
      stub: 1,
      testsTotal: 5,
      testsPassed: 3,
      completionPercent: 33,
    });

    codeLab.setStatusFilter('PASSED');
    const passed = await firstValueFrom(codeLab.filteredTasks$);
    expect(passed.map((t) => t.id)).toEqual(['task-passed']);

    codeLab.setStatusFilter('ALL');
    codeLab.selectTag('#unit');
    const unitTasks = await firstValueFrom(codeLab.filteredTasks$);
    expect(unitTasks.map((t) => t.id)).toEqual(['task-passed', 'task-stub']);
  });
});
