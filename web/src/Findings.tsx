// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Assessment, Finding, Regime } from './types';
import { formatDay, hasStarted, levels, ratingWords, regimes, todayText } from './words';

/** All results for one set of answers, grouped by law. "full" opens every explanation, as the audit paper does. */
export function Findings({ assessment, full = false }: { assessment: Assessment; full?: boolean }) {
  const present = assessment.regimes.filter(({ regime }) => assessment.findings.some((f) => f.regime === regime));
  return (
    <>
      <OpenQuestions assessment={assessment} />
      {present.length === 0 && (
        <p className="note">
          On these answers, none of the rules in this tool apply. Other laws may still matter. See{' '}
          <a href="./#sources">what is not covered</a>.
        </p>
      )}
      {present.map((rating) => (
        <section key={rating.regime} className="panel stack">
          <h2>{regimes[rating.regime]}</h2>
          <p>{describe(rating.regime, ratingWords(rating))}</p>
          <ul className="findings">
            {assessment.findings
              .filter(({ regime }) => regime === rating.regime)
              .sort(byWeight)
              .map((finding) => (
                <FindingItem key={finding.rule} finding={finding} full={full} />
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

const kinds: Finding['kind'][] = ['class', 'duty', 'guidance', 'note'];
const seriousness = Object.keys(levels);
const byWeight = (a: Finding, b: Finding) =>
  Number(b.certain) - Number(a.certain) ||
  kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
  seriousness.indexOf(a.level) - seriousness.indexOf(b.level);

function describe(regime: Regime, words: string) {
  if (regime === 'guidelines') return 'Not law. These are recommendations from the Indian government.';
  return `Rating: ${words}.`;
}

function OpenQuestions({ assessment }: { assessment: Assessment }) {
  if (assessment.open.length === 0) return null;
  return (
    <section className="note warn stack">
      <h2>Needs review</h2>
      <p>These answers are missing or unsure. Until they are settled, the rating shows the most serious possibility.</p>
      <ul>
        {assessment.open.map(({ question, label, answer }) => (
          <li key={question}>
            {label}: {answer.toLowerCase()}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FindingItem({ finding, full }: { finding: Finding; full: boolean }) {
  const { title, text, cite, link, starts, dateNote, fine, lawyer, because, certain, kind, checkedOn } = finding;
  return (
    <li>
      <p className="date">{starts && kind !== 'note' ? <StartDate starts={starts} /> : 'Note'}</p>
      <div className="stack">
        <h3>{title}</h3>
        {!certain && (
          <p className="status warn">May apply, depending on: {because.map(({ label }) => label).join(', ')}</p>
        )}
        <p>{text}</p>
        {lawyer && (
          <p className="note">
            <strong>Check with a lawyer.</strong> {lawyer}
          </p>
        )}
        <p className="quiet small">
          <a href={link}>{cite}</a>, checked on {formatDay(checkedOn)}.
        </p>
        <details open={full}>
          <summary>Why this is here</summary>
          <dl className="answers">
            {because.map(({ question, label, answer }) => (
              <div key={question}>
                <dt>{label}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
          {dateNote && <p>Date: {dateNote}</p>}
          {fine && <p>Fines: {fine}</p>}
        </details>
      </div>
    </li>
  );
}

function StartDate({ starts }: { starts: string }) {
  const started = hasStarted(starts, todayText());
  return (
    <>
      {started ? 'Since ' : 'From '}
      <time dateTime={starts}>{formatDay(starts)}</time>
    </>
  );
}
