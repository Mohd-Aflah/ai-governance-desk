// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useState } from 'react';
import workedCases from '../../cases/worked-cases.json';
import type { PageProps } from './App';
import type { Answers } from './types';
import { differences, levels, type WorkedCase } from './words';

const cases = workedCases.cases as unknown as WorkedCase[];
const bases = workedCases.bases as unknown as Record<string, Answers>;

/** Runs the same worked cases as the automatic tests, live, and shows whether the results agree. */
export function CasesPage({ desk, onError }: PageProps) {
  const [results, setResults] = useState<string[][]>();

  useEffect(() => {
    Promise.all(
      cases.map(async (item) => differences(item, await desk.assess({ ...bases[item.base], ...item.answers }))),
    ).then(setResults, onError);
  }, [desk, onError]);

  const agreeing = results?.filter((result) => result.length === 0).length;
  return (
    <article className="cases">
      <h1>Worked cases</h1>
      <p>
        Each case was worked out from the article it names, before the tool was run on it. The page has just run all of
        them again through the rules. Agreement shows that the tool follows this reading of the law. It does not show
        that the reading is right.
      </p>
      <p role="status" className="score">
        {results ? `${agreeing} of ${cases.length} cases agree.` : 'Running the cases.'}
      </p>
      <ul>
        {cases.map((item, index) => (
          <li key={item.title}>
            <h2>{item.title}</h2>
            <p>{item.why}</p>
            <p className="small">{item.article}</p>
            <p className="outcome">
              Expected: {levels[item.level]}
              {item.needsReview && ', needs review'}
              {results && (
                <strong className={results[index].length === 0 ? 'agrees' : 'differs'}>
                  {results[index].length === 0 ? 'Agrees' : `Differs: ${results[index].join(' ')}`}
                </strong>
              )}
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}
