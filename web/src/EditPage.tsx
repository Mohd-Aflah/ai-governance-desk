// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useRef, useState } from 'react';
import type { PageProps } from './App';
import { Stamp } from './Marks';
import { QuestionField } from './QuestionField';
import type { Assessment, Details, Status, SystemFile } from './types';
import { statuses } from './words';

const blank: Details = { name: '', owner: '', purpose: '', supplier: '', status: 'planned', answers: {} };

export function EditPage(props: PageProps & { number: number | null }) {
  const { desk, onError, number } = props;
  const [start, setStart] = useState<{ version: number; details: Details } | null>(
    number === null ? { version: 0, details: blank } : null,
  );

  useEffect(() => {
    if (number === null) return;
    desk.open(number).then(({ file }) => setStart({ version: file.version, details: file.details }), onError);
  }, [desk, number, onError]);

  return start ? <Editor {...props} {...start} /> : <p role="status">Fetching the file.</p>;
}

interface EditorProps extends PageProps {
  number: number | null;
  version: number;
  details: Details;
}

function Editor({ desk, catalogue, onError, number, version, details: first }: EditorProps) {
  const [details, setDetails] = useState(first);
  const [basedOn, setBasedOn] = useState(version);
  const [assessment, setAssessment] = useState<Assessment>();
  const [problems, setProblems] = useState<Record<string, string[]>>({});
  const [theirs, setTheirs] = useState<SystemFile>();
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const latest = useRef(0);

  // Answers can arrive out of order from the server, so only the newest request counts.
  useEffect(() => {
    const request = ++latest.current;
    desk.assess(details.answers).then((result) => {
      if (request === latest.current) setAssessment(result);
    }, onError);
  }, [desk, details.answers, onError]);

  const change = (part: Partial<Details>) => setDetails((old) => ({ ...old, ...part }));

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const result = await desk.save(number, { basedOn, details });
      setProblems(result.problems ?? {});
      if (result.status === 'saved') location.hash = `#/file/${result.file!.number}`;
      if (result.status === 'unchanged') setMessage('Nothing has changed, so there is nothing to save.');
      if (result.status === 'invalid') setMessage('Some fields need your attention before this can be saved.');
      if (result.status === 'stale') setTheirs(result.file);
    } catch (problem) {
      onError(problem);
    } finally {
      setSaving(false);
    }
  }

  const asked = catalogue.questions.filter(({ id }) => assessment?.asked.includes(id));
  return (
    <form
      className="editor"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div>
        <h1>{number === null ? 'Add a system' : `Change ${first.name}`}</h1>
        <section className="details" aria-labelledby="details">
          <h2 id="details">Details</h2>
          <TextField id="name" label="Name" value={details.name} problems={problems} onChange={change} />
          <TextField id="owner" label="Owner" value={details.owner} problems={problems} onChange={change} />
          <TextField
            id="supplier"
            label="Supplier, if bought"
            value={details.supplier}
            problems={problems}
            onChange={change}
          />
          <TextField
            id="purpose"
            label="What it is for"
            value={details.purpose}
            problems={problems}
            onChange={change}
            long
          />
          <div className="field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              value={details.status}
              onChange={(event) => change({ status: event.target.value as Status })}
            >
              {Object.entries(statuses).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </section>
        {catalogue.sections
          .filter(({ id }) => asked.some(({ section }) => section === id))
          .map(({ id, title }) => (
            <section key={id} aria-labelledby={`section-${id}`}>
              <h2 id={`section-${id}`}>{title}</h2>
              {asked
                .filter(({ section }) => section === id)
                .map((question) => (
                  <QuestionField
                    key={question.id}
                    question={question}
                    chosen={details.answers[question.id] ?? []}
                    onChange={(chosen) => change({ answers: { ...details.answers, [question.id]: chosen } })}
                  />
                ))}
            </section>
          ))}
      </div>
      <aside aria-label="Rating so far">
        <h2>Rating so far</h2>
        {assessment && (
          <>
            <Stamp rating={assessment} needsReview={assessment.needsReview} />
            <p>{describeOpen(assessment.open.map(({ label }) => label))}</p>
          </>
        )}
        {theirs ? (
          <Conflict
            theirs={theirs}
            onTakeTheirs={() => {
              setDetails(theirs.details);
              setBasedOn(theirs.version);
              setTheirs(undefined);
            }}
            onKeepMine={() => {
              setBasedOn(theirs.version);
              setTheirs(undefined);
            }}
          />
        ) : (
          <button type="submit" disabled={saving}>
            Save
          </button>
        )}
        <a href={number === null ? '#/' : `#/file/${number}`}>Leave without saving</a>
        <p role="status">{message}</p>
      </aside>
    </form>
  );
}

const LONGEST_LIST = 6;

function describeOpen(labels: string[]) {
  if (labels.length === 0) return 'Every question is settled.';
  if (labels.length > LONGEST_LIST) return `${labels.length} questions are still open.`;
  return `Still open: ${labels.join(', ')}.`;
}

interface ConflictProps {
  theirs: SystemFile;
  onTakeTheirs: () => void;
  onKeepMine: () => void;
}

function Conflict({ theirs, onTakeTheirs, onKeepMine }: ConflictProps) {
  return (
    <div className="conflict" role="alert">
      <p>
        <strong>Not saved.</strong> {theirs.who} saved version {theirs.version} while you were editing. Look at{' '}
        <a href={`#/file/${theirs.number}`} target="_blank" rel="opener">
          their version
        </a>{' '}
        first.
      </p>
      <button type="button" onClick={onTakeTheirs}>
        Continue from their version
      </button>
      <button type="button" className="plain" onClick={onKeepMine}>
        Keep my form, so I can save it over theirs
      </button>
    </div>
  );
}

interface TextFieldProps {
  id: 'name' | 'owner' | 'purpose' | 'supplier';
  label: string;
  value: string;
  long?: boolean;
  problems: Record<string, string[]>;
  onChange: (part: Partial<Details>) => void;
}

function TextField({ id, label, value, long, problems, onChange }: TextFieldProps) {
  const problem = problems[id]?.join(' ');
  const shared = {
    id,
    value,
    'aria-invalid': problem !== undefined,
    'aria-describedby': problem ? `${id}-problem` : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {long ? (
        <textarea {...shared} rows={3} maxLength={1000} onChange={(event) => onChange({ [id]: event.target.value })} />
      ) : (
        <input {...shared} maxLength={120} onChange={(event) => onChange({ [id]: event.target.value })} />
      )}
      {problem && (
        <p id={`${id}-problem`} className="problem">
          {problem}
        </p>
      )}
    </div>
  );
}
