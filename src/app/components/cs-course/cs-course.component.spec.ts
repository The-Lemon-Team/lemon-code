import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CsCourseComponent } from './cs-course.component';

describe('CsCourseComponent', () => {
  it('should render course modules and topics from API', async () => {
    await TestBed.configureTestingModule({
      imports: [CsCourseComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CsCourseComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/cs-course');
    req.flush({
      dbConnected: false,
      dbError: null,
      dbTarget: '192.168.1.100:5432/lemon_code_db',
      courseRoot: 'cs-course',
      book: {
        title: 'Теоретический минимум по Computer Science',
        author: 'Владстон Феррейра Фило',
        language: 'TypeScript + Jest',
      },
      modules: [
        {
          id: 'cs-foundations',
          folderPath: 'clusters/01-foundations',
          order: 1,
          title: 'Основы вычислительного мышления',
          subtitle: 'Идеи, логика, комбинаторика и вероятность',
          bookChapter: 'Глава 1',
          description: 'Описание модуля',
          icon: 'calculate',
          color: '#986801',
          prerequisites: [],
          topicsCount: 1,
          plannedCount: 1,
          theoryDoneCount: 0,
          quizDoneCount: 0,
          codeDoneCount: 0,
          completionPercent: 0,
        },
      ],
      topics: [
        {
          id: 'models-and-pseudocode',
          moduleId: 'cs-foundations',
          order: 1,
          globalOrder: 1,
          folderPath: 'clusters/01-foundations/01-models-and-pseudocode',
          title: 'Идеи, псевдокод и математические модели',
          bookRef: 'Раздел 1.1',
          summary: 'Краткое описание',
          description: 'Подробное описание',
          keyConcepts: ['Псевдокод'],
          prerequisites: [],
          difficulty: 'easy',
          estimatedMinutes: 25,
          theoryMarkdown: '# Заголовок\n\nТекст с **жирным** и `кодом`.',
          quizQuestions: [
            {
              id: 'q-1',
              prompt: 'Тестовый вопрос?',
              options: ['Да', 'Нет'],
            },
          ],
          task: {
            id: 'cs-01-01-models',
            title: 'Псевдокод',
            description: 'Задача',
            entryFile: 'clusters/01-foundations/01-models-and-pseudocode/task.ts',
            testSuite: 'clusters/01-foundations/01-models-and-pseudocode/task.test.ts',
            status: 'STUB',
            testsTotal: 0,
            testsPassed: 0,
            testsFailed: 0,
            durationMs: null,
            lastLogs: [],
            lastRunAt: null,
          },
          progress: {
            planStatus: 'PLANNED',
            assignedNote: '',
            targetDate: null,
            theoryCompleted: false,
            quizScore: null,
            quizTotal: 1,
            quizPassed: false,
            quizAnswers: {},
            quizFeedback: [],
            updatedAt: null,
          },
        },
      ],
      lastRunTimestamp: null,
    });

    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Основы вычислительного мышления');
    expect(compiled.textContent).toContain('Идеи, псевдокод и математические модели');
    httpMock.verify();
  });
});
