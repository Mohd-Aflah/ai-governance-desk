// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { clearFiles } from './browserDesk';
import { CasesPage } from './CasesPage';
import { KeyRefused, keepKey, type Desk } from './desk';
import { EditPage } from './EditPage';
import { FilePage } from './FilePage';
import { LawPage } from './LawPage';
import { PaperPage } from './PaperPage';
import { RegisterPage } from './RegisterPage';
import type { Catalogue } from './types';
import { formatDay, isOld, todayText } from './words';

const REPO = 'https://github.com/Mohd-Aflah/ai-governance-desk';

export interface PageProps {
  desk: Desk;
  catalogue: Catalogue;
  onError: (problem: unknown) => void;
}

const readPlace = () => location.hash.replace(/^#\/?/, '');

export function App({ openDesk }: { openDesk: () => Promise<Desk> }) {
  const [place, setPlace] = useState(readPlace);
  const [ready, setReady] = useState<{ desk: Desk; catalogue: Catalogue }>();
  const [problem, setProblem] = useState<unknown>();
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const follow = () => {
      setProblem(undefined);
      setPlace(readPlace());
      main.current?.focus();
      scrollTo(0, 0);
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);

  useEffect(() => {
    openDesk()
      .then(async (desk) => setReady({ desk, catalogue: await desk.catalogue() }))
      .catch(setProblem);
  }, [openDesk]);

  return (
    <>
      <header className="top">
        <a className="name" href="#/">
          AI governance desk
        </a>
        <nav aria-label="Pages">
          <NavLink to="" place={place}>
            Register
          </NavLink>
          <NavLink to="cases" place={place}>
            Worked cases
          </NavLink>
          <NavLink to="law" place={place}>
            Sources and limits
          </NavLink>
        </nav>
      </header>
      <p className="notice">
        <strong>This is an aid, not legal advice.</strong> No lawyer has reviewed these rules. Check important decisions
        with one.
        {ready && isOld(ready.catalogue.law.checkedOn, todayText()) && (
          <strong>
            {' '}
            The rules were last checked on {formatDay(ready.catalogue.law.checkedOn)} and may be out of date.
          </strong>
        )}
      </p>
      <main ref={main} tabIndex={-1}>
        {problem !== undefined ? (
          <Trouble problem={problem} local={ready?.desk.local ?? false} />
        ) : ready ? (
          choosePage(place, { ...ready, onError: setProblem })
        ) : (
          <p role="status">Opening the register. The first visit downloads about 2 MB.</p>
        )}
      </main>
      <footer>
        <p>© 2026 Mohammed Aflah</p>
        <p>
          <a href="mailto:support@aflah.xyz">support@aflah.xyz</a>
        </p>
        <p>
          <a href={REPO}>Source code on GitHub</a>
        </p>
      </footer>
    </>
  );
}

function choosePage(place: string, props: PageProps): ReactNode {
  const [area, number, view] = place.split('/');
  if (area === 'cases') return <CasesPage {...props} />;
  if (area === 'law') return <LawPage {...props} />;
  if (area === 'new') return <EditPage {...props} number={null} />;
  if (area === 'file' && /^\d+$/.test(number ?? '')) {
    const file = { ...props, number: Number(number) };
    if (view === 'edit') return <EditPage {...file} key={number} />;
    if (view === 'paper') return <PaperPage {...file} key={number} />;
    return <FilePage {...file} key={number} />;
  }
  return <RegisterPage {...props} />;
}

function NavLink({ to, place, children }: { to: string; place: string; children: ReactNode }) {
  return (
    <a href={`#/${to}`} aria-current={place === to ? 'page' : undefined}>
      {children}
    </a>
  );
}

function Trouble({ problem, local }: { problem: unknown; local: boolean }) {
  if (problem instanceof KeyRefused) return <KeyForm />;
  return (
    <section className="trouble" role="alert">
      <h1>This page could not be opened</h1>
      <p>{problem instanceof Error ? problem.message : String(problem)}</p>
      <button type="button" onClick={() => location.reload()}>
        Try again
      </button>
      {local && (
        <button
          type="button"
          className="plain"
          onClick={() => {
            clearFiles(localStorage);
            location.reload();
          }}
        >
          Delete my files and start with the samples
        </button>
      )}
    </section>
  );
}

function KeyForm() {
  return (
    <form
      className="key"
      onSubmit={(event) => {
        event.preventDefault();
        keepKey(String(new FormData(event.currentTarget).get('key')));
        location.reload();
      }}
    >
      <h1>Open the register</h1>
      <label htmlFor="key">Your key</label>
      <input id="key" name="key" type="password" autoComplete="off" required />
      <p>Whoever runs the server gave you a key. It is forgotten when you close this tab.</p>
      <button type="submit">Open</button>
    </form>
  );
}
