// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { describe, expect, it } from 'vitest';
import type { Assessment, Entry, Finding, Question, Status } from './types';
import { choose, diary, differences, hasStarted, isOld, ratingWords, type WorkedCase } from './words';

const question = (multi: boolean): Question => ({ id: 'q', section: 's', label: '', text: '', multi, options: [] });
const finding = (part: Partial<Finding>) =>
  ({ rule: 'r', regime: 'eu', kind: 'duty', certain: true, ...part }) as Finding;
const result = (part: Partial<Assessment>) =>
  ({ level: 'high', confirmed: 'high', needsReview: false, findings: [], ...part }) as Assessment;
const system = (number: number, findings: Finding[]) =>
  ({ file: { number, details: { name: `S${number}`, status: 'in-use' } }, assessment: { findings } }) as unknown as Entry;

describe('rating words', () => {
  it('never show the lower level while a higher one is possible', () => {
    expect(ratingWords({ level: 'prohibited', confirmed: 'general' })).toBe('May be banned');
    expect(ratingWords({ level: 'high', confirmed: 'high' })).toBe('High-risk');
  });
});

describe('choosing answers', () => {
  it('replaces the answer when only one is allowed', () => {
    expect(choose(question(false), ['yes'], 'no')).toEqual(['no']);
    expect(choose(question(false), ['yes'], 'yes')).toEqual(['yes']);
  });

  it('adds and removes answers, and keeps "none" apart', () => {
    expect(choose(question(true), ['a'], 'b')).toEqual(['a', 'b']);
    expect(choose(question(true), ['a', 'b'], 'a')).toEqual(['b']);
    expect(choose(question(true), ['a', 'b'], 'none')).toEqual(['none']);
    expect(choose(question(true), ['none'], 'a')).toEqual(['a']);
    expect(choose(question(true), ['none'], 'none')).toEqual([]);
  });

  it('takes "unsure" beside other answers, but never beside "none"', () => {
    expect(choose(question(true), ['a'], 'unsure')).toEqual(['a', 'unsure']);
    expect(choose(question(true), ['none'], 'unsure')).toEqual(['unsure']);
    expect(choose(question(true), ['a', 'unsure'], 'none')).toEqual(['none']);
    expect(choose(question(false), ['yes'], 'unsure')).toEqual(['unsure']);
  });
});

describe('dates', () => {
  it('count the first day as started', () => {
    expect(hasStarted('2026-12-02', '2026-12-02')).toBe(true);
    expect(hasStarted('2027-12-02', '2026-12-29')).toBe(false);
  });

  it('warn when the rules have not been checked for half a year', () => {
    expect(isOld('2026-12-29', '2027-06-27')).toBe(false);
    expect(isOld('2026-12-29', '2027-06-28')).toBe(true);
  });

  it('list each coming day once, with its files, without notes and retired systems', () => {
    const entry = (number: number, status: Status, findings: Finding[]) =>
      ({ file: { number, details: { name: `S${number}`, status } }, assessment: { findings } }) as unknown as Entry;
    const later = finding({ starts: '2027-12-02' });
    const days = diary(
      [
        entry(1, 'in-use', [
          later,
          later,
          finding({ starts: '2025-02-02' }),
          finding({ kind: 'note', starts: '2028-01-01' }),
        ]),
        entry(2, 'planned', [later, finding({ starts: '2027-05-13', regime: 'dpdp' })]),
        entry(3, 'retired', [later]),
      ],
      '2026-12-29',
    );
    expect(days.map(({ date, files }) => [date, files.map(({ number }) => number)])).toEqual([
      ['2027-05-13', [2]],
      ['2027-12-02', [1, 2]],
    ]);
  });

  it('list a day once for each law, with rules that may apply, and without a duty that starts today', () => {
    const days = diary(
      [
        system(1, [
          finding({ starts: '2027-05-13' }),
          finding({ starts: '2027-05-13', regime: 'dpdp', certain: false }),
          finding({ starts: '2026-12-29' }),
        ]),
      ],
      '2026-12-29',
    );
    expect(days.map(({ date, regime }) => [date, regime])).toEqual([
      ['2027-05-13', 'eu'],
      ['2027-05-13', 'dpdp'],
    ]);
  });
});

describe('worked cases', () => {
  const expected = {
    level: 'high',
    applies: ['r'],
    absent: ['x'],
    starts: { r: '2027-12-02' },
  } as unknown as WorkedCase;

  it('agree only when everything matches', () => {
    expect(differences(expected, result({ findings: [finding({ starts: '2027-12-02' })] }))).toEqual([]);
  });

  it('name every difference', () => {
    const wrong = result({ level: 'duties', needsReview: true, findings: [finding({ rule: 'x' })] });
    expect(differences(expected, wrong)).toHaveLength(5);
  });

  it('differ when a rule that should be open is certain or missing', () => {
    const open = { level: 'prohibited', confirmed: 'general', needsReview: true, possible: ['r'] } as WorkedCase;
    const answer = (findings: Finding[]) =>
      result({ level: 'prohibited', confirmed: 'general', needsReview: true, findings });
    expect(differences(open, answer([finding({ certain: false })]))).toEqual([]);
    expect(differences(open, answer([finding({ certain: true })]))).toEqual(['r should be open.']);
    expect(differences(open, answer([]))).toEqual(['r should be open.']);
  });
});
