// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Rating } from './types';
import { fileNumber, ratingWords } from './words';

/** The coloured digits on the edge of a file, as on office shelves where a misplaced file breaks the pattern. */
export function EdgeNumber({ number }: { number: number }) {
  const text = fileNumber(number);
  return (
    <span className="edge" role="img" aria-label={`File ${text}`}>
      {[...text].map((digit, place) => (
        <span key={place} className={`digit d${digit}`} aria-hidden="true">
          {digit}
        </span>
      ))}
    </span>
  );
}

export function Stamp({ rating, needsReview }: { rating: Rating; needsReview: boolean }) {
  return (
    <span className="stamps">
      <span className={`stamp ${rating.level}`}>{ratingWords(rating)}</span>
      {needsReview && <span className="stamp review">Needs review</span>}
    </span>
  );
}
