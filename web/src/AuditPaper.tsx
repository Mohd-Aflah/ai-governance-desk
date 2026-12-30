// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { ReactNode } from 'react';
import { Findings } from './Findings';
import { Head } from './Head';
import { AnswerList, History, SystemHead } from './Parts';
import type { Paper } from './types';
import { fileNumber, formatMoment } from './words';

/** The whole record of one system on one page, for printing or for another program. */
export function AuditPaper({ paper, picker }: { paper?: Paper; picker: ReactNode }) {
  return (
    <div data-view="paper" className="stack">
      <Head title="Audit paper">
        The whole record of one system: rating, duties, answers, history, and the points where the law is unclear.
      </Head>
      <div className="panel tools">
        {picker}
        {paper && (
          <>
            <button type="button" className="main" onClick={() => print()}>
              Print
            </button>
            <button type="button" onClick={() => download(paper)}>
              Download as JSON
            </button>
          </>
        )}
      </div>
      {paper ? <Record paper={paper} /> : <p className="note">Choose a system to see its record.</p>}
    </div>
  );
}

function Record({ paper }: { paper: Paper }) {
  return (
    <>
      <p className="note">
        <strong>Audit paper for system {fileNumber(paper.file.number)}</strong>, prepared on{' '}
        {formatMoment(paper.preparedAt)}. {paper.notice}
      </p>
      <SystemHead paper={paper} />
      <Findings assessment={paper.assessment} full />
      <AnswerList answers={paper.answers} />
      <History history={paper.history} />
      <section className="panel stack">
        <h2>Open points in the law</h2>
        {paper.openPoints.map(({ title, text }) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>Not covered</h2>
        <ul>
          {paper.notCovered.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      </section>
      <section className="panel stack">
        <h2>Sources</h2>
        <ul>
          {paper.sources.map(({ id, title, url }) => (
            <li key={id}>
              {title}: <span className="address">{url}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function download(paper: Paper) {
  const address = URL.createObjectURL(new Blob([JSON.stringify(paper, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = `audit-paper-${fileNumber(paper.file.number)}-v${paper.file.version}.json`;
  link.click();
  URL.revokeObjectURL(address);
}
