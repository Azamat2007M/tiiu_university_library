import { LocalizedString } from './admin';

export interface Category {
  id: number;
  name: LocalizedString;
  slug?: string;
}