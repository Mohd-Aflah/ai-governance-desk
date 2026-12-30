// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Question } from './types';
import { choose } from './words';

interface Props {
  question: Question;
  chosen: string[];
  onChange: (chosen: string[]) => void;
}

/** One question with its choices. Every question also offers "Unsure". */
export function QuestionField({ question, chosen, onChange }: Props) {
  const options = [...question.options, { id: 'unsure', label: 'Unsure', help: undefined }];
  return (
    <fieldset>
      <legend>{question.text}</legend>
      {question.help && <p className="quiet small">{question.help}</p>}
      {question.multi && <p className="quiet small">Choose all that fit.</p>}
      {options.map(({ id, label, help }) => (
        <label key={id} className="tick">
          <input
            type={question.multi ? 'checkbox' : 'radio'}
            name={question.id}
            checked={chosen.includes(id)}
            onChange={() => onChange(choose(question, chosen, id))}
          />
          <span>
            {label}
            {help && <small>{help}</small>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
