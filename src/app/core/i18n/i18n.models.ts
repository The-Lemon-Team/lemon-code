export type SupportedLocale = 'ru' | 'en';

export interface Translations {
  app: {
    title: string;
    subtitle: string;
  };
  nav: {
    jsLab: string;
    csCourse: string;
  };
  theme: {
    light: string;
    dark: string;
    switchToLight: string;
    switchToDark: string;
  };
  language: {
    ariaLabel: string;
    toggleTitle: string;
    ru: string;
    en: string;
  };
  common: {
    close: string;
    cancel: string;
    save: string;
    refresh: string;
    tasksCount: string;
    greeting: string;
  };
}
