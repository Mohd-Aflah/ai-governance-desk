// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { ReactNode } from 'react';

/** The title of a view. */
export const Head = ({ title, children }: { title: string; children: ReactNode }) => (
  <header className="head">
    <h1>{title}</h1>
    <p>{children}</p>
  </header>
);
