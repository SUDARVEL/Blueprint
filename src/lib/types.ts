export type QType = 'MCQ' | 'TF' | 'SAQ' | 'CSAQ';
export type Level = 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create';

/** Number inputs are kept as typed text so an empty box stays empty. */
export interface Sub { id: string; marks: string; time: string }
export interface TypeRow { id: string; type: QType; n: string; marks: string; time: string; groups: Sub[][] }
export interface Setup {
  totalQ: string; totalMarks: string; totalTime: string;
  mode: 'split' | 'custom';
  rows: TypeRow[];
}
export interface MapEntry { topic: string; clos: string[]; fw: string[]; cat: Level[] }
export interface Content {
  setup: Setup;
  map: Record<string, MapEntry>;
  targets: { clo: Record<string, string>; topic: Record<string, string> };
  /** Topics the coordinator added with “+ Add a topic”. */
  extraTopics: string[];
  rules: { follow: boolean; swap: boolean };
}
export interface Usage { id: string; name: string; by: string; status: 'Draft' | 'Scheduled' | 'In review'; date?: string; note?: string; overrides: number }
export interface ChangeRow { label: string; before: string; after: string; dir: 'More' | 'Less' | 'No change' | 'New' | 'Removed' }
export interface Blueprint {
  id: string; course: string; year: string; semester: string; exam: string;
  status: 'draft' | 'published' | 'archived';
  /** Status to go back to when an archived blueprint is restored. */
  before?: 'draft' | 'published';
  step: 1 | 2 | 3;
  version: number;
  content: Content;
  editing?: Content;
  usedCount: number; usages: Usage[];
  updated: string; publishedOn?: string; justUpdated?: boolean;
  lastChange?: ChangeRow[]; told?: boolean;
  /** Kept in this year’s list although it belongs to an older year. */
  carriedInto?: string;
}
/** One exam question. Each CSAQ sub-question is one question. */
export interface Question {
  key: string; label: string; type: QType; marks: number | null; time: number;
  num?: number; group?: number; sub?: string;
}

export type ItemOrigin = 'blueprint' | 'bank' | 'old' | 'heba' | 'hand';
export interface Part {
  id: string; slot?: string; text: string; marks: string; time: string;
  topic: string; clos: string[]; level: Level | ''; fw: string[]; bankId?: string;
  response: 'type' | 'draw';
}
export interface Item {
  id: string; type: QType; text: string; options: string[]; correct: number; answer: string;
  time: string; parts: Part[]; mustAnswer: boolean; restrict: boolean;
  origin: ItemOrigin; edited?: string; kept?: Record<string, string>; heba?: 'match' | 'review';
}
export interface Paper {
  id: string; name: string; course: string; year: string; exam: string;
  blueprint?: string; match: boolean; items: Item[]; marksMode: 'equal' | 'custom';
  status: 'Draft' | 'In review' | 'Scheduled'; schedule?: { date: string; time: string; batch: string };
  notes: string[]; updated: string; totalMarks: string; totalTime: string;
  dropped?: Record<string, string>;
}
export interface Notice { id: string; text: string; when: string; kind: 'ask' | 'year' | 'info'; read: boolean }
