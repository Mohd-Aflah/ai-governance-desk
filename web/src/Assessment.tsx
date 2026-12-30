// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Desk } from './desk';
import { Head } from './Head';
import { Mark } from './Parts';
import { QuestionField } from './QuestionField';
import type { Assessment as Result, Catalogue, Details, Paper, Status, SystemFile } from './types';
import { statuses } from './words';

const blank: Details = { name: '', owner: '', purpose: '', supplier: '', status: 'planned', answers: {} };

interface Shared {
  desk: Desk;
  catalogue: Catalogue;
  onError: (problem: unknown) => void;
  /** Tells the page whether leaving would lose changes. */
  unsaved: RefObject<boolean>;
  saved: (file: SystemFile) => void;
}

/** Details and questionnaire of one system, with the rating that follows from the answers so far. */
export function Assessment({
  paper,
  isNew,
  picker,
  ...shared
}: Shared & { paper?: Paper; isNew: boolean; picker: ReactNode }) {
  const file = isNew ? undefined : paper?.file;
  return (
    <div data-view="assessment" className="stack">
      <Head title="Assessment">
        Answer what you know about the system. Only questions that matter for it are asked, and the rating follows each
        answer. Choose Unsure rather than guess.
      </Head>
      <div className="panel tools">{picker}</div>
      {isNew || file ? (
        <Editor
          key={file ? `${file.number} ${file.version}` : 'new'}
          {...shared}
          number={file?.number ?? null}
          version={file?.version ?? 0}
          details={file?.details ?? blank}
        />
      ) : (
        <p role="status">Fetching the system.</p>
      )}
    </div>
  );
}

interface EditorProps extends Shared {
  number: number | null;
  version: number;
  details: Details;
}

function Editor({ desk, catalogue, onError, unsaved, saved, number, version, details: first }: EditorProps) {
  const [details, setDetails] = useState(first);
  const [basedOn, setBasedOn] = useState(version);
  const [assessment, setAssessment] = useState<Result>();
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

  useEffect(() => {
    unsaved.current = details !== first;
    return () => {
      unsaved.current = false;
    };
  }, [details, first, unsaved]);

  const change = (part: Partial<Details>) => setDetails((old) => ({ ...old, ...part }));

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const result = await desk.save(number, { basedOn, details });
      setProblems(result.problems ?? {});
      if (result.status === 'saved') saved(result.file!);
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
      <div className="stack">
        <section className="panel stack" aria-label="Details">
          <h2>{number === null ? 'New system' : 'Details'}</h2>
          <div className="pair">
            <TextField id="name" label="Name" value={details.name} problems={problems} onChange={change} />
            <TextField id="owner" label="Owner" value={details.owner} problems={problems} onChange={change} />
            <TextField
              id="supplier"
              label="Supplier, if bought"
              value={details.supplier}
              problems={problems}
              onChange={change}
            />
            <label>
              Status
              <select value={details.status} onChange={(event) => change({ status: event.target.value as Status })}>
                {Object.entries(statuses).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <TextField
            id="purpose"
            label="What it is for"
            value={details.purpose}
            problems={problems}
            onChange={change}
            long
          />
        </section>
        {catalogue.sections
          .filter(({ id }) => asked.some(({ section }) => section === id))
          .map(({ id, title }) => (
            <section key={id} className="panel stack" aria-label={title}>
              <h2>{title}</h2>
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
      <aside className="panel stack" aria-label="Rating so far">
        <h2>Rating so far</h2>
        {assessment && (
          <>
            <Mark rating={assessment} needsReview={assessment.needsReview} />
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
          <div className="row">
            <button type="submit" className="main" disabled={saving}>
              Save
            </button>
            <button type="button" disabled={details === first} onClick={() => setDetails(first)}>
              Undo changes
            </button>
          </div>
        )}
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
    <div className="note bad stack" role="alert">
      <p>
        <strong>Not saved.</strong> {theirs.who} saved version {theirs.version} while you were editing. Look at{' '}
        <a href="./#obligations" target="_blank" rel="opener">
          their version
        </a>{' '}
        first.
      </p>
      <button type="button" onClick={onTakeTheirs}>
        Continue from their version
      </button>
      <button type="button" onClick={onKeepMine}>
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
    value,
    'aria-invalid': problem !== undefined,
    'aria-describedby': problem ? `${id}-problem` : undefined,
  };
  return (
    <div className="field">
      <label>
        {label}
        {long ? (
          <textarea
            {...shared}
            rows={3}
            maxLength={1000}
            onChange={(event) => onChange({ [id]: event.target.value })}
          />
        ) : (
          <input {...shared} maxLength={120} onChange={(event) => onChange({ [id]: event.target.value })} />
        )}
      </label>
      {problem && (
        <p id={`${id}-problem`} className="status bad">
          {problem}
        </p>
      )}
    </div>
  );
}
