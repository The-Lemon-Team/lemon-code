import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let service: I18nService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(I18nService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should default to Russian or English locale', () => {
    expect(['ru', 'en']).toContain(service.currentLocale);
  });

  it('should translate keys correctly in Russian and English', () => {
    service.setLocale('ru');
    expect(service.t('nav.jsLab')).toBe('Лаборатория JS');
    expect(service.t('nav.csCourse')).toBe('Курс CS');

    service.setLocale('en');
    expect(service.t('nav.jsLab')).toBe('JS Lab');
    expect(service.t('nav.csCourse')).toBe('CS Course');
  });

  it('should interpolate parameters', () => {
    service.setLocale('ru');
    expect(service.t('common.greeting', { name: 'CS' })).toBe('Раздел CS');

    service.setLocale('en');
    expect(service.t('common.greeting', { name: 'CS' })).toBe('Section CS');
  });

  it('should toggle locale between ru and en', () => {
    service.setLocale('ru');
    service.toggleLocale();
    expect(service.currentLocale).toBe('en');
    service.toggleLocale();
    expect(service.currentLocale).toBe('ru');
  });
});
