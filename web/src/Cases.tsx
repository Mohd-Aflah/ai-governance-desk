// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { useEffect, useState } from 'react';
import workedCases from '../../cases/worked-cases.json';
import type { Desk } from './desk';
import { Head } from './Head';
import type { Answers, Level } from './types';
import { differences, levels, type WorkedCase } from './words';

const cases = workedCases.cases as unknown as WorkedCase[];
const bases = workedCases.bases as unknown as Record<string, Answers>;

/** True once the view has been opened, so that work for it does not start before. */
function useOpened(view: string) {
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const look = () => location.hash === `#${view}` && setOpened(true);
    look();
    addEventListener('hashchange', look);
    return () => removeEventListener('hashchange', look);
  }, [view]);
  return opened;
}

/** Runs the same worked cases as the automatic tests, live, and shows whether the results agree. */
export function Cases({ desk, onError }: { desk: Desk; onError: (problem: unknown) => void }) {
  const [results, setResults] = useState<string[][]>();
  const [level, setLevel] = useState<Level | ''>('');
  const opened = useOpened('cases');

  useEffect(() => {
    if (!opened) return;
    Promise.all(
      cases.map(async (item) => differences(item, await desk.assess({ ...bases[item.base], ...item.answers }))),
    ).then(setResults, onError);
  }, [desk, onError, opened]);

  const agreeing = results?.filter((result) => result.length === 0).length;
  const shown = cases.map((item, index) => ({ item, index })).filter(({ item }) => !level || item.level === level);
  return (
    <div data-view="cases" className="stack">
      <Head title="Worked cases">
        Each case was worked out from the article it names, before the tool was run on it. This page runs all of them
        again through the rules. Agreement shows that the tool follows this reading of the law. It does not show that
        the reading is right.
      </Head>
      <div className="panel tools">
        <p role="status" className="score">
          {results ? `${agreeing} of ${cases.length} cases agree` : 'Running the cases'}
        </p>
        <label className="picker">
          Expected rating
          <select value={level} onChange={(event) => setLevel(event.target.value as Level | '')}>
            <option value="">All ratings</option>
            {Object.entries(levels).map(([id, words]) => (
              <option key={id} value={id}>
                {words}
              </option>
            ))}
          </select>
        </label>
        <p className="quiet small">{shown.length} shown</p>
      </div>
      <div className="panel scroll">
        <table className="fold cases">
          <thead>
            <tr>
              <th scope="col">Case and reason</th>
              <th scope="col">Article</th>
              <th scope="col">Expected</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ item, index }) => (
              <tr key={item.title}>
                <th scope="row">
                  {item.title}
                  <small>{item.why}</small>
                </th>
                <td data-label="Article">{item.article}</td>
                <td data-label="Expected">
                  {levels[item.level]}
                  {item.needsReview && ', needs review'}
                </td>
                <td data-label="Result">
                  {results && (
                    <span className={results[index].length === 0 ? 'status good' : 'status bad'}>
                      {results[index].length === 0 ? 'Agrees' : `Differs: ${results[index].join(' ')}`}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
