// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useState } from 'react';
import type { PageProps } from './App';
import { Findings } from './Findings';
import { EdgeNumber, Stamp } from './Marks';
import type { Change, Paper } from './types';
import { formatDay, formatMoment, ratingWords, statuses } from './words';

const tabs = { rating: 'Rating and duties', answers: 'Answers', history: 'History' };
type Tab = keyof typeof tabs;

export function FilePage({ desk, onError, number }: PageProps & { number: number }) {
  const [paper, setPaper] = useState<Paper>();
  const [tab, setTab] = useState<Tab>('rating');

  useEffect(() => {
    desk.open(number).then(setPaper, onError);
  }, [desk, number, onError]);

  if (!paper) return <p role="status">Fetching the file.</p>;
  return (
    <article>
      <FileHead paper={paper} />
      <p className="actions">
        <a className="button" href={`#/file/${number}/edit`}>
          Change this file
        </a>
        <a className="button plain" href={`#/file/${number}/paper`}>
          Audit paper
        </a>
      </p>
      <div className="tabs" role="group" aria-label="Parts of the file">
        {(Object.keys(tabs) as Tab[]).map((id) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {tabs[id]}
          </button>
        ))}
      </div>
      <div className="sheet">
        {tab === 'rating' && <Findings assessment={paper.assessment} />}
        {tab === 'answers' && <AnswerList answers={paper.answers} />}
        {tab === 'history' && <History history={paper.history} />}
      </div>
    </article>
  );
}

export function FileHead({ paper: { file, assessment } }: { paper: Paper }) {
  const { name, purpose, owner, supplier, status } = file.details;
  return (
    <header className={`cover large ${status}`}>
      <EdgeNumber number={file.number} />
      <div className="about">
        <h1>{name}</h1>
        <p>{purpose}</p>
        <dl className="facts">
          <div>
            <dt>Owner</dt>
            <dd>{owner}</dd>
          </div>
          <div>
            <dt>Supplier</dt>
            <dd>{supplier || 'Built in-house'}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{statuses[status]}</dd>
          </div>
          <div>
            <dt>Version</dt>
            <dd>
              {file.version}, saved by {file.who} on {formatMoment(file.at)}
            </dd>
          </div>
        </dl>
      </div>
      <Stamp rating={assessment} needsReview={assessment.needsReview} />
    </header>
  );
}

export function AnswerList({ answers }: { answers: Paper['answers'] }) {
  const sections = [...new Set(answers.map(({ section }) => section))];
  return sections.map((section) => (
    <section key={section} className="answers">
      <h2>{section}</h2>
      <dl>
        {answers
          .filter((answer) => answer.section === section)
          .map(({ text, answer }) => (
            <div key={text}>
              <dt>{text}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
      </dl>
    </section>
  ));
}

export function History({ history }: { history: Change[] }) {
  return (
    <ol className="history" reversed>
      {[...history].reverse().map((change) => (
        <li key={change.version}>
          <h2>Version {change.version}</h2>
          <p>
            {change.who}, {formatMoment(change.at)}. Rated “{ratingWords(change)}”
            {change.needsReview && ', needs review'}, with the rules of {formatDay(change.rulesCheckedOn)}.
          </p>
          <table>
            <thead>
              <tr>
                <th scope="col">What changed</th>
                <th scope="col">Before</th>
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              {change.fields.map(({ label, from, to }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{from || 'Empty'}</td>
                  <td>{to || 'Empty'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </li>
      ))}
    </ol>
  );
}
