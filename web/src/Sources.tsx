// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { Head } from './Head';
import type { Catalogue } from './types';
import { formatDay } from './words';

export function Sources({ catalogue: { law, rules, questions } }: { catalogue: Catalogue }) {
  return (
    <div data-view="sources" className="stack">
      <Head title="Sources and limits">
        The desk holds {rules} rules and {questions.length} questions, of which it asks only those that matter. The
        rules are paraphrased from the texts below, last checked on {formatDay(law.checkedOn)}. Law changes: after some
        months, treat the dates here as out of date until someone checks them again.
      </Head>
      <section className="panel stack">
        <h2>Sources</h2>
        <div className="scroll">
          <table className="fold sources">
            <thead>
              <tr>
                <th scope="col">Text</th>
                <th scope="col">Publisher</th>
                <th scope="col">Official</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {law.sources.map(({ id, title, publisher, url, official, note }) => (
                <tr key={id}>
                  <th scope="row">
                    <a href={url}>{title}</a>
                  </th>
                  <td data-label="Publisher">{publisher}</td>
                  <td data-label="Official">{official ? 'Yes' : 'No'}</td>
                  <td data-label="Note">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel stack">
        <h2>Where the law or the sources are unclear</h2>
        {law.openPoints.map(({ title, text }) => (
          <div key={title} className="measure">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2>Not covered</h2>
        <p>These can matter for your system, but the desk has no rules for them.</p>
        <ul className="measure">
          {law.notCovered.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
