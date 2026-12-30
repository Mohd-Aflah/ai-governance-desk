// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { ReactNode } from 'react';
import { Findings } from './Findings';
import { Head } from './Head';
import { SystemHead } from './Parts';
import type { Paper } from './types';

/** The rating of one system and every duty that follows from the answers. */
export function Obligations({
  paper,
  picker,
  open,
}: {
  paper?: Paper;
  picker: ReactNode;
  open: (view: string) => void;
}) {
  return (
    <div data-view="obligations" className="stack">
      <Head title="Obligations">
        What the rules in this tool list for one system: each duty with its start date, the article it comes from and
        the answers that led to it.
      </Head>
      <div className="panel tools">
        {picker}
        {paper && (
          <>
            <button type="button" onClick={() => open('assessment')}>
              Change the answers
            </button>
            <button type="button" onClick={() => open('paper')}>
              Audit paper
            </button>
          </>
        )}
      </div>
      {paper ? (
        <>
          <SystemHead paper={paper} />
          <Findings assessment={paper.assessment} />
        </>
      ) : (
        <p className="note">Choose a system to see its duties, or add one in the register.</p>
      )}
    </div>
  );
}
