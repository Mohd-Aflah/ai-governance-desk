// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useState } from 'react';
import type { PageProps } from './App';
import { AnswerList, FileHead, History } from './FilePage';
import { Findings } from './Findings';
import type { Paper } from './types';
import { fileNumber, formatMoment } from './words';

/** The whole record of one system on one page, for printing or for another program. */
export function PaperPage({ desk, onError, number }: PageProps & { number: number }) {
  const [paper, setPaper] = useState<Paper>();

  useEffect(() => {
    desk.open(number).then(setPaper, onError);
  }, [desk, number, onError]);

  if (!paper) return <p role="status">Preparing the paper.</p>;
  return (
    <article className="paper">
      <p className="actions">
        <button type="button" onClick={() => print()}>
          Print
        </button>
        <button type="button" className="plain" onClick={() => download(paper)}>
          Download as JSON
        </button>
        <a href={`#/file/${number}`}>Back to the file</a>
      </p>
      <p className="paper-notice">
        <strong>Audit paper for file {fileNumber(number)}</strong>, prepared on {formatMoment(paper.preparedAt)}.{' '}
        {paper.notice}
      </p>
      <FileHead paper={paper} />
      <Findings assessment={paper.assessment} full />
      <h2 className="part">Answers</h2>
      <AnswerList answers={paper.answers} />
      <h2 className="part">History</h2>
      <History history={paper.history} />
      <h2 className="part">Open points in the law</h2>
      <dl className="points">
        {paper.openPoints.map(({ title, text }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <h2 className="part">Not covered</h2>
      <ul>
        {paper.notCovered.map((gap) => (
          <li key={gap}>{gap}</li>
        ))}
      </ul>
      <h2 className="part">Sources</h2>
      <ul>
        {paper.sources.map(({ id, title, url }) => (
          <li key={id}>
            {title}: <span className="address">{url}</span>
          </li>
        ))}
      </ul>
    </article>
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
