// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Change, Entry, Paper, Rating } from './types';
import { fileNumber, formatDay, formatMoment, ratingWords, statuses } from './words';

/** The rating in words. The colour only repeats what the words say. */
export function Mark({ rating, needsReview }: { rating: Rating; needsReview: boolean }) {
  return (
    <span className="marks">
      <span className={`mark ${rating.level}`}>{ratingWords(rating)}</span>
      {needsReview && <span className="mark review">Needs review</span>}
    </span>
  );
}

interface PickerProps {
  entries: Entry[];
  number: number | null;
  choose: (number: number | null) => void;
  /** Adds the choice of a new system, for the questionnaire. */
  withNew?: boolean;
}

/** Chooses the system that the views on assessment, obligations and audit paper show. */
export const SystemPicker = ({ entries, number, choose, withNew }: PickerProps) => (
  <label className="picker">
    System
    <select value={number ?? ''} onChange={(event) => choose(event.target.value ? Number(event.target.value) : null)}>
      {(withNew || number === null) && <option value="">{withNew ? 'New system' : 'Choose a system'}</option>}
      {entries.map(({ file }) => (
        <option key={file.number} value={file.number}>
          {fileNumber(file.number)} {file.details.name}
        </option>
      ))}
    </select>
  </label>
);

export function SystemHead({ paper: { file, assessment } }: { paper: Paper }) {
  const { name, purpose, owner, supplier, status } = file.details;
  return (
    <section className="panel stack">
      <div className="title">
        <h2>
          {fileNumber(file.number)} {name}
        </h2>
        <Mark rating={assessment} needsReview={assessment.needsReview} />
      </div>
      <p>{purpose}</p>
      <dl className="facts about">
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
    </section>
  );
}

export function AnswerList({ answers }: { answers: Paper['answers'] }) {
  const sections = [...new Set(answers.map(({ section }) => section))];
  return (
    <section className="panel stack">
      <h2>Answers</h2>
      {sections.map((section) => (
        <div key={section}>
          <h3>{section}</h3>
          <dl className="answers">
            {answers
              .filter((answer) => answer.section === section)
              .map(({ text, answer }) => (
                <div key={text}>
                  <dt>{text}</dt>
                  <dd>{answer}</dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
    </section>
  );
}

export function History({ history }: { history: Change[] }) {
  return (
    <section className="panel stack">
      <h2>History</h2>
      {[...history].reverse().map((change) => (
        <div key={change.version}>
          <h3>Version {change.version}</h3>
          <p>
            {change.who}, {formatMoment(change.at)}. Rated “{ratingWords(change)}”
            {change.needsReview && ', needs review'}, with the rules of {formatDay(change.rulesCheckedOn)}.
          </p>
          <div className="scroll">
            <table className="changes">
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
          </div>
        </div>
      ))}
    </section>
  );
}
