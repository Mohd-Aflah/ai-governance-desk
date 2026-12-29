// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useState } from 'react';
import type { PageProps } from './App';
import { clearFiles, keepName, readName } from './browserDesk';
import { EdgeNumber, Stamp } from './Marks';
import type { Entry } from './types';
import { diary, fileNumber, formatDay, regimes, statuses, todayText } from './words';

export function RegisterPage({ desk, catalogue, onError }: PageProps) {
  const [entries, setEntries] = useState<Entry[]>();

  useEffect(() => {
    desk.list().then(setEntries, onError);
  }, [desk, onError]);

  if (!entries) return <p role="status">Fetching the files.</p>;
  return (
    <>
      <div className="intro">
        <h1>Register of AI systems</h1>
        <p>
          Describe a system and answer a short questionnaire. The desk rates it under the EU AI Act and India's data
          protection law, lists the duties with their dates, and shows which of your answers led to each one.
        </p>
        <a className="button" href="#/new">
          Add a system
        </a>
      </div>
      <div className="desk">
        <section aria-labelledby="files">
          <h2 id="files">Files</h2>
          {entries.length === 0 && <p>There are no files yet. Add your first system.</p>}
          <ul className="shelf">
            {entries.map((entry) => (
              <FileCover key={entry.file.number} entry={entry} />
            ))}
          </ul>
          <p className="key-line">
            Cover colour: <span className="chip planned">planned</span> <span className="chip in-use">in use</span>{' '}
            <span className="chip retired">retired</span>
          </p>
        </section>
        <div>
          <Diary entries={entries} />
          {desk.local && <DemoNote />}
          <p className="checked">Rules last checked against the sources on {formatDay(catalogue.law.checkedOn)}.</p>
        </div>
      </div>
    </>
  );
}

function FileCover({ entry: { file, assessment } }: { entry: Entry }) {
  const { name, owner, purpose, status } = file.details;
  return (
    <li className={`cover ${status}`}>
      <EdgeNumber number={file.number} />
      <div className="about">
        <h3>
          <a href={`#/file/${file.number}`}>{name}</a>
        </h3>
        <p>{purpose}</p>
        <p className="small">
          {owner}. {statuses[status]}.
        </p>
      </div>
      <Stamp rating={assessment} needsReview={assessment.needsReview} />
    </li>
  );
}

function Diary({ entries }: { entries: Entry[] }) {
  const days = diary(entries, todayText());
  return (
    <section className="diary" aria-labelledby="diary">
      <h2 id="diary">Dates ahead</h2>
      {days.length === 0 && <p>No duty in this register is waiting for a start date.</p>}
      <ol>
        {days.map(({ date, regime, files }) => (
          <li key={date + regime}>
            <time dateTime={date}>{formatDay(date)}</time>
            <p>{regimes[regime]}. Rules start for:</p>
            <ul>
              {files.map(({ number, name }) => (
                <li key={number}>
                  <a href={`#/file/${number}`}>
                    {fileNumber(number)} {name}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DemoNote() {
  const [name, setName] = useState(() => readName(localStorage));
  return (
    <section className="demo" aria-labelledby="demo">
      <h2 id="demo">About this demo</h2>
      <p>
        The five sample systems are invented. Your files stay in this browser and are not sent anywhere. The rating runs
        here too, in the same C# library that the server uses.
      </p>
      <label htmlFor="who">Name to show in the history</label>
      <input
        id="who"
        value={name}
        maxLength={60}
        placeholder="Visitor"
        onChange={(event) => {
          setName(event.target.value);
          keepName(localStorage, event.target.value);
        }}
      />
      <button
        type="button"
        className="plain"
        onClick={() => {
          if (!confirm('Delete your files in this browser and bring back the samples?')) return;
          clearFiles(localStorage);
          location.reload();
        }}
      >
        Reset the demo
      </button>
    </section>
  );
}
