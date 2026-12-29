// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Answers, Assessment, Catalogue, Entry, Paper, SaveRequest, SaveResult } from './types';

/** What the pages need. One version talks to the server, the other works inside the browser. */
export interface Desk {
  /** True when the data stays in this browser. */
  local: boolean;
  catalogue(): Promise<Catalogue>;
  assess(answers: Answers): Promise<Assessment>;
  list(): Promise<Entry[]>;
  open(number: number): Promise<Paper>;
  /** Saves a new system when no number is given. */
  save(number: number | null, request: SaveRequest): Promise<SaveResult>;
}

export class KeyRefused extends Error {}

const KEY = 'governance-desk-key';

export const keepKey = (key: string) => sessionStorage.setItem(KEY, key);

export function serverDesk(): Desk {
  async function call<T>(path: string, method = 'GET', body?: unknown, allowed: number[] = []): Promise<T> {
    const headers: Record<string, string> = { 'X-Api-Key': sessionStorage.getItem(KEY) ?? '' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`/api/${path}`, { method, headers, body: JSON.stringify(body) });
    if (response.status === 401) throw new KeyRefused('The server did not accept this key.');
    if (response.status === 404) throw new Error('There is no file with this number.');
    if (!response.ok && !allowed.includes(response.status)) {
      throw new Error(`The server answered with error ${response.status}.`);
    }
    return response.json() as Promise<T>;
  }
  return {
    local: false,
    catalogue: () => call('catalogue'),
    assess: (answers) => call('assess', 'POST', answers),
    list: () => call('systems'),
    open: (number) => call(`systems/${number}`),
    save: (number, request) =>
      number === null ? call('systems', 'POST', request, [400]) : call(`systems/${number}`, 'PUT', request, [400, 409]),
  };
}
