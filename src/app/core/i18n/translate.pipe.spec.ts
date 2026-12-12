import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';
import { TranslatePipe } from './translate.pipe';

describe('TranslatePipe', () => {
  let pipe: TranslatePipe;
  let service: I18nService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TranslatePipe,
        I18nService,
        { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
      ],
    });
    pipe = TestBed.inject(TranslatePipe);
    service = TestBed.inject(I18nService);
  });

  it('should transform key to translation', () => {
    service.setLocale('ru');
    expect(pipe.transform('nav.csCourse')).toBe('Курс CS');

    service.setLocale('en');
    expect(pipe.transform('nav.csCourse')).toBe('CS Course');
  });

  it('should handle params interpolation', () => {
    service.setLocale('ru');
    expect(pipe.transform('common.tasksCount', { count: 5 })).toBe('5 задач');
  });

  it('should return empty string for empty key', () => {
    expect(pipe.transform('')).toBe('');
  });
});
