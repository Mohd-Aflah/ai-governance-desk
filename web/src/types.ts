// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah. These shapes mirror the records in Governance.Core.
export type Level = 'notCovered' | 'general' | 'duties' | 'high' | 'prohibited';
export type Regime = 'eu' | 'dpdp' | 'guidelines';
export type Answers = Record<string, string[]>;

export interface Option {
  id: string;
  label: string;
  help?: string;
}
export interface Question {
  id: string;
  section: string;
  label: string;
  text: string;
  help?: string;
  multi: boolean;
  options: Option[];
}
export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  official: boolean;
  note: string;
}
export interface OpenPoint {
  title: string;
  text: string;
}
export interface Catalogue {
  notice: string;
  sections: { id: string; title: string }[];
  questions: Question[];
  law: { checkedOn: string; sources: Source[]; openPoints: OpenPoint[]; notCovered: string[] };
  rules: number;
}
export interface Reason {
  question: string;
  label: string;
  answer: string;
}
export interface Finding {
  rule: string;
  regime: Regime;
  kind: 'class' | 'duty' | 'note' | 'guidance';
  level: Level;
  certain: boolean;
  title: string;
  text: string;
  cite: string;
  link: string;
  checkedOn: string;
  because: Reason[];
  starts?: string;
  dateNote?: string;
  fine?: string;
  lawyer?: string;
}
export interface Rating {
  level: Level;
  confirmed: Level;
}
export interface Assessment extends Rating {
  needsReview: boolean;
  regimes: (Rating & { regime: Regime })[];
  findings: Finding[];
  open: Reason[];
  asked: string[];
  checkedOn: string;
}
export type Status = 'planned' | 'in-use' | 'retired';
export interface Details {
  name: string;
  owner: string;
  purpose: string;
  supplier: string;
  status: Status;
  answers: Answers;
}
export interface SystemFile {
  number: number;
  version: number;
  details: Details;
  at: string;
  who: string;
}
export interface Change extends Rating {
  version: number;
  at: string;
  who: string;
  fields: { label: string; from: string; to: string }[];
  needsReview: boolean;
  rulesCheckedOn: string;
}
export interface FileWithHistory {
  file: SystemFile;
  history: Change[];
}
export interface Entry {
  file: SystemFile;
  assessment: Assessment;
}
export interface SaveRequest {
  basedOn: number;
  details: Details;
}
export interface SaveResult {
  status: 'saved' | 'unchanged' | 'invalid' | 'stale';
  file?: SystemFile;
  change?: Change;
  problems?: Record<string, string[]>;
}
export interface Paper {
  notice: string;
  preparedAt: string;
  file: SystemFile;
  answers: { section: string; text: string; answer: string }[];
  assessment: Assessment;
  history: Change[];
  sources: Source[];
  openPoints: OpenPoint[];
  notCovered: string[];
}
