import pt from './pt.json';
import en from './en.json';

export type Lang = 'pt' | 'en';
export type Theme = 'preprint' | 'dark';

export const translations = { pt, en } as const;

export const globalI18n = {
  pt: {
    controls: pt.controls,
    masthead: pt.masthead,
    nav: pt.nav,
    home: pt.home,
  },
  en: {
    controls: en.controls,
    masthead: en.masthead,
    nav: en.nav,
    home: en.home,
  },
} as const;
