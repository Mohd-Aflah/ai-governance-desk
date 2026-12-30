// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useState } from 'react';
import { clearFiles, keepName, readName } from './browserDesk';
import { Head } from './Head';
import { Mark } from './Parts';
import type { Entry, Level } from './types';
import { diary, fileNumber, formatDay, levels, regimes, statuses, todayText } from './words';

interface Props {
  entries: Entry[];
  local: boolean;
  checkedOn: string;
  open: (number: number | null, view: string) => void;
}

export function Register({ entries, local, checkedOn, open }: Props) {
  const days = diary(entries, todayText());
  const next = (number: number) => days.find(({ files }) => files.some((file) => file.number === number));
  return (
    <div data-view="register" className="stack">
      <Head title="Register of AI systems">
        Describe a system and answer a short questionnaire. The desk rates it under the EU AI Act and India's data
        protection law, lists the duties with their dates, and shows which of your answers led to each one.
      </Head>
      <Summary entries={entries} />
      <section className="panel stack">
        <div className="title">
          <h2>Systems</h2>
          <button type="button" className="main" onClick={() => open(null, 'assessment')}>
            Add a system
          </button>
        </div>
        {entries.length === 0 ? (
          <p>There are no systems yet. Add the first one.</p>
        ) : (
          <div className="scroll">
            <table className="fold systems">
              <thead>
                <tr>
                  <th scope="col">No.</th>
                  <th scope="col">System</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Status</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Next start date</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(({ file: { number, details }, assessment }) => {
                  const day = next(number);
                  return (
                    <tr key={number}>
                      <td>{fileNumber(number)}</td>
                      <th scope="row">
                        <button type="button" className="plain" onClick={() => open(number, 'obligations')}>
                          {details.name}
                        </button>
                        <small>{details.purpose}</small>
                      </th>
                      <td data-label="Owner">{details.owner}</td>
                      <td data-label="Status">{statuses[details.status]}</td>
                      <td data-label="Rating">
                        <Mark rating={assessment} needsReview={assessment.needsReview} />
                      </td>
                      <td data-label="Next start date">{day ? formatDay(day.date) : 'None ahead'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="cols">
        <section className="panel stack">
          <h2>Dates ahead</h2>
          {days.length === 0 && <p>No duty in this register is waiting for a start date.</p>}
          {days.map(({ date, regime, files }) => (
            <div key={date + regime}>
              <h3>
                <time dateTime={date}>{formatDay(date)}</time>
              </h3>
              <p>{regimes[regime]}. Rules start for:</p>
              <ul className="links">
                {files.map(({ number, name }) => (
                  <li key={number}>
                    <button type="button" className="plain" onClick={() => open(number, 'obligations')}>
                      {fileNumber(number)} {name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="quiet small">Rules last checked against the sources on {formatDay(checkedOn)}.</p>
        </section>
        {local && <DemoNote />}
      </div>
    </div>
  );
}

function Summary({ entries }: { entries: Entry[] }) {
  const count = (level: Level) => entries.filter(({ assessment }) => assessment.level === level).length;
  return (
    <section className="panel stack" aria-label="Systems by rating">
      <dl className="facts">
        <div>
          <dt>Systems</dt>
          <dd>{entries.length}</dd>
        </div>
        {(Object.keys(levels) as Level[]).map((level) => (
          <div key={level}>
            <dt>{levels[level]}</dt>
            <dd>{count(level)}</dd>
          </div>
        ))}
        <div>
          <dt>Needs review</dt>
          <dd>{entries.filter(({ assessment }) => assessment.needsReview).length}</dd>
        </div>
      </dl>
      <p className="quiet small">Each system is counted at the most serious rating that is still possible.</p>
    </section>
  );
}

function DemoNote() {
  const [name, setName] = useState(() => readName(localStorage));
  return (
    <section className="panel stack">
      <h2>Where this register is kept</h2>
      <p>
        The five sample systems are invented. What you enter stays in this browser and is not sent anywhere. The rating
        runs here too, in the same C# library that the server uses.
      </p>
      <label>
        Name to show in the history
        <input
          value={name}
          maxLength={60}
          placeholder="Visitor"
          onChange={(event) => {
            setName(event.target.value);
            keepName(localStorage, event.target.value);
          }}
        />
      </label>
      <button
        type="button"
        className="start"
        onClick={() => {
          if (!confirm('Delete your systems in this browser and bring back the samples?')) return;
          clearFiles(localStorage);
          location.reload();
        }}
      >
        Bring back the samples
      </button>
    </section>
  );
}
