// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Answers, Assessment, Entry, Finding, Level, Question, Rating, Regime, Status } from './types';

/** From the most to the least serious. */
export const levels: Record<Level, string> = {
  prohibited: 'Banned',
  high: 'High-risk',
  duties: 'Specific duties',
  general: 'General rules only',
  notCovered: 'Not covered',
};

const possible: Record<Level, string> = {
  prohibited: 'May be banned',
  high: 'May be high-risk',
  duties: 'May have duties',
  general: 'General rules at most',
  notCovered: 'Not covered',
};

export const regimes: Record<Regime, string> = {
  eu: 'EU AI Act',
  dpdp: 'India: Digital Personal Data Protection Act',
  guidelines: 'India: AI Governance Guidelines (voluntary)',
};

export const statuses: Record<Status, string> = { planned: 'Planned', 'in-use': 'In use', retired: 'Retired' };

/** Always names the most serious level that is still possible, so an open answer never looks safer. */
export const ratingWords = ({ level, confirmed }: Rating) => (level === confirmed ? levels[level] : possible[level]);

export const fileNumber = (number: number) => String(number).padStart(4, '0');

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const moment = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short' });

export const formatDay = (date: string) => day.format(new Date(date));
export const formatMoment = (date: string) => moment.format(new Date(date));

/** Compares calendar days, both written as year-month-day. */
export const hasStarted = (starts: string, today: string) => starts <= today;
export const todayText = () => new Date().toISOString().slice(0, 10);

const DAYS_UNTIL_OLD = 180;

/** Law changes, so the page warns once nobody has checked the rules for half a year. */
export const isOld = (checkedOn: string, today: string) =>
  (Date.parse(today) - Date.parse(checkedOn)) / 86_400_000 > DAYS_UNTIL_OLD;

/** Ticks or clears one option. "None" and the other answers exclude each other. */
export function choose(question: Question, chosen: string[], option: string): string[] {
  if (!question.multi || option === 'none') return chosen.includes(option) && question.multi ? [] : [option];
  if (chosen.includes(option)) return chosen.filter((id) => id !== option);
  return [...chosen.filter((id) => id !== 'none'), option];
}

export interface DiaryDay {
  date: string;
  regime: Regime;
  files: { number: number; name: string }[];
}

/** Lists the coming start dates of binding rules, with the files that each one affects. */
export function diary(entries: Entry[], today: string): DiaryDay[] {
  const days = new Map<string, DiaryDay>();
  for (const { file, assessment } of entries) {
    if (file.details.status === 'retired') continue;
    for (const { starts, regime, kind } of assessment.findings) {
      if (!starts || kind === 'note' || hasStarted(starts, today)) continue;
      const entry = days.get(starts + regime) ?? { date: starts, regime, files: [] };
      if (!entry.files.some(({ number }) => number === file.number)) {
        entry.files.push({ number: file.number, name: file.details.name });
      }
      days.set(starts + regime, entry);
    }
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export interface WorkedCase {
  title: string;
  article: string;
  why: string;
  base: string;
  answers: Answers;
  level: Level;
  confirmed?: Level;
  needsReview?: boolean;
  applies?: string[];
  possible?: string[];
  absent?: string[];
  starts?: Record<string, string>;
}

/** Lists every way in which a result differs from the expected one. */
export function differences(expected: WorkedCase, result: Assessment): string[] {
  const find = (rule: string): Finding | undefined => result.findings.find((finding) => finding.rule === rule);
  const wrong = (rules: string[] | undefined, isRight: (rule: string) => boolean, text: string) =>
    (rules ?? []).filter((rule) => !isRight(rule)).map((rule) => `${rule} ${text}`);
  return [
    ...(result.level === expected.level ? [] : [`The level is ${result.level}.`]),
    ...(result.confirmed === (expected.confirmed ?? expected.level) ? [] : [`${result.confirmed} is confirmed.`]),
    ...(result.needsReview === (expected.needsReview ?? false) ? [] : ['The review mark differs.']),
    ...wrong(expected.applies, (rule) => find(rule)?.certain === true, 'should apply.'),
    ...wrong(expected.possible, (rule) => find(rule)?.certain === false, 'should be open.'),
    ...wrong(expected.absent, (rule) => !find(rule), 'should not appear.'),
    ...wrong(
      Object.keys(expected.starts ?? {}),
      (rule) => find(rule)?.starts === expected.starts?.[rule],
      'has another date.',
    ),
  ];
}
