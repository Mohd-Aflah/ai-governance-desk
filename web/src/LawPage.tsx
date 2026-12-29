// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { PageProps } from './App';
import { formatDay } from './words';

export function LawPage({ catalogue: { law, rules, questions } }: PageProps) {
  return (
    <article className="law">
      <h1>Sources and limits</h1>
      <p>
        The desk holds {rules} rules and {questions.length} questions, of which it asks only those that matter. The
        rules are paraphrased from the texts below, last checked on {formatDay(law.checkedOn)}. Law changes: after some
        months, treat the dates here as out of date until someone checks them again.
      </p>
      <h2>Where the law or the sources are unclear</h2>
      <dl className="points">
        {law.openPoints.map(({ title, text }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <h2>Not covered</h2>
      <p>These can matter for your system, but the desk has no rules for them.</p>
      <ul>
        {law.notCovered.map((gap) => (
          <li key={gap}>{gap}</li>
        ))}
      </ul>
      <h2>Sources</h2>
      <ul className="sources">
        {law.sources.map(({ id, title, publisher, url, official, note }) => (
          <li key={id}>
            <h3>
              <a href={url}>{title}</a>
            </h3>
            <p>
              {publisher}. {official ? 'Official source.' : 'Not an official source.'}
            </p>
            <p>{note}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
