// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Assessment } from './Assessment';
import { AuditPaper } from './AuditPaper';
import { clearFiles } from './browserDesk';
import { Cases } from './Cases';
import { KeyRefused, keepKey, type Desk } from './desk';
import { Head } from './Head';
import { Obligations } from './Obligations';
import { SystemPicker } from './Parts';
import { Register } from './Register';
import { Sources } from './Sources';
import type { Catalogue, Entry, Paper } from './types';
import { formatDay, isOld, todayText } from './words';

export function App({ openDesk }: { openDesk: () => Promise<Desk> }) {
  const [ready, setReady] = useState<{ desk: Desk; catalogue: Catalogue }>();
  const [problem, setProblem] = useState<unknown>();

  useEffect(() => {
    openDesk()
      .then(async (desk) => setReady({ desk, catalogue: await desk.catalogue() }))
      .catch(setProblem);
  }, [openDesk]);

  return (
    <>
      <p className="note warn notice">
        <strong>This is an aid, not legal advice.</strong> No lawyer has reviewed these rules. Check important decisions
        with one.
        {ready && isOld(ready.catalogue.law.checkedOn, todayText()) && (
          <strong>
            {' '}
            The rules were last checked on {formatDay(ready.catalogue.law.checkedOn)} and may be out of date.
          </strong>
        )}
      </p>
      {problem !== undefined ? (
        <Trouble problem={problem} local={ready?.desk.local ?? false} />
      ) : ready ? (
        <Views {...ready} onError={setProblem} />
      ) : (
        <Opening />
      )}
    </>
  );
}

const Opening = () => (
  <>
    <Head title="Register of AI systems">Rates AI systems under the EU AI Act and Indian data protection law.</Head>
    <p role="status">Opening the register. The first visit downloads about 2 MB.</p>
  </>
);

const OPEN = 'governance-desk-open';

/** All views work on one chosen system. No number means a new one. */
function Views({ desk, catalogue, onError }: { desk: Desk; catalogue: Catalogue; onError: (p: unknown) => void }) {
  const [entries, setEntries] = useState<Entry[]>();
  const [number, setNumber] = useState<number | null>();
  const [paper, setPaper] = useState<Paper>();
  const [round, setRound] = useState(0);
  const unsaved = useRef(false);

  const choose = useCallback((next: number | null) => {
    setNumber(next);
    sessionStorage.setItem(OPEN, String(next ?? ''));
  }, []);

  useEffect(() => {
    desk.list().then((list) => {
      setEntries(list);
      const last = Number(sessionStorage.getItem(OPEN));
      const first = list.find(({ file }) => file.number === last) ?? list[0];
      setNumber((known) => (known === undefined ? (first?.file.number ?? null) : known));
    }, onError);
  }, [desk, onError, round]);

  useEffect(() => {
    let current = true;
    if (number === null || number === undefined) return setPaper(undefined);
    desk.open(number).then((opened) => current && setPaper(opened), onError);
    return () => {
      current = false;
    };
  }, [desk, number, onError, round]);

  if (!entries || number === undefined) return <Opening />;

  const open = (next: number | null, view: string) => {
    if (next !== number) {
      if (unsaved.current && !confirm('Your changes to the open system are not saved. Leave them?')) return;
      choose(next);
    }
    location.hash = view;
  };
  const show = (view: string) => {
    location.hash = view;
  };
  const pick = (next: number | null) => open(next, location.hash.slice(1));
  const shown = paper?.file.number === number ? paper : undefined;
  const picker = <SystemPicker entries={entries} number={number} choose={pick} />;
  return (
    <>
      <Register entries={entries} local={desk.local} checkedOn={catalogue.law.checkedOn} open={open} />
      <Assessment
        desk={desk}
        catalogue={catalogue}
        onError={onError}
        paper={shown}
        isNew={number === null}
        unsaved={unsaved}
        picker={<SystemPicker entries={entries} number={number} choose={pick} withNew />}
        saved={(file) => {
          choose(file.number);
          setRound((old) => old + 1);
          show('obligations');
        }}
      />
      <Obligations paper={shown} picker={picker} open={show} />
      <AuditPaper paper={shown} picker={picker} />
      <Cases desk={desk} onError={onError} />
      <Sources catalogue={catalogue} />
    </>
  );
}

function Trouble({ problem, local }: { problem: unknown; local: boolean }) {
  if (problem instanceof KeyRefused) return <KeyForm />;
  return (
    <section className="panel stack narrow" role="alert">
      <h1>This page could not be opened</h1>
      <p>{problem instanceof Error ? problem.message : String(problem)}</p>
      <div className="row">
        <button type="button" className="main" onClick={() => location.reload()}>
          Try again
        </button>
        {local && (
          <button
            type="button"
            onClick={() => {
              clearFiles(localStorage);
              location.reload();
            }}
          >
            Delete my systems and start with the samples
          </button>
        )}
      </div>
    </section>
  );
}

function KeyForm() {
  return (
    <form
      className="panel stack narrow"
      onSubmit={(event) => {
        event.preventDefault();
        keepKey(String(new FormData(event.currentTarget).get('key')));
        location.reload();
      }}
    >
      <h1>Open the register</h1>
      <label>
        Your key
        <input name="key" type="password" autoComplete="off" required />
      </label>
      <p>Whoever runs the server gave you a key. It is forgotten when you close this tab.</p>
      <button type="submit" className="main start">
        Open
      </button>
    </form>
  );
}
