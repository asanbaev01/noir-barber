import type { Locale } from '@noir/shared';
import { en } from './locales/en';
import { ky } from './locales/ky';
import { ru } from './locales/ru';
import type { Dictionary } from './types';

export const dictionaries: Record<Locale, Dictionary> = { ky, ru, en };
