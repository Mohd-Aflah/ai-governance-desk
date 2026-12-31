// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserDesk, clearFiles, keepName, type Engine } from './browserDesk';
import { KeyRefused, keepKey, serverDesk } from './desk';
import type { SaveRequest, SystemFile } from './types';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  } as Storage;
}

/** Stands in for the C# engine, which has its own tests. It refuses old versions as the real one does. */
const engine: Engine = {
  ReadCatalogue: () => '{}',
  Assess: () => '{"level":"general"}',
  PreparePaper: (record) => record,
  Save(current, number, request, who) {
    const file = current === null ? null : (JSON.parse(current) as SystemFile);
    const wanted = JSON.parse(request) as SaveRequest;
    if ((file?.version ?? 0) !== wanted.basedOn) return JSON.stringify({ status: 'stale', file });
    const version = wanted.basedOn + 1;
    return JSON.stringify({
      status: 'saved',
      file: { number: file?.number ?? number, version, details: wanted.details, who, at: '' },
      change: { version, who },
    });
  },
};

const request = (basedOn: number, name = 'A system'): SaveRequest => ({
  basedOn,
  details: { name, owner: 'Team', purpose: 'Test', supplier: '', status: 'planned', answers: {} },
});

describe('the desk in the browser', () => {
  it('starts with the samples, numbered in order', async () => {
    const desk = browserDesk(engine, memoryStorage(), [request(0, 'One'), request(0, 'Two')]);
    const names = (await desk.list()).map(({ file }) => [file.number, file.details.name, file.who]);
    expect(names).toEqual([
      [1, 'One', 'Sample data'],
      [2, 'Two', 'Sample data'],
    ]);
  });

  it('keeps edits and their history under the name of the visitor', async () => {
    const storage = memoryStorage();
    keepName(storage, ' Asha ');
    await browserDesk(engine, storage, []).save(null, request(0));
    await browserDesk(engine, storage, []).save(1, request(1, 'New name'));
    const record = await browserDesk(engine, storage, []).open(1);
    expect(record.file.details.name).toBe('New name');
    expect(record.history).toEqual([
      { version: 1, who: 'Asha' },
      { version: 2, who: 'Asha' },
    ]);
  });

  it('does not overwrite an edit made in another tab', async () => {
    const storage = memoryStorage();
    const [first, second] = [browserDesk(engine, storage, [request(0)]), browserDesk(engine, storage, [])];
    await first.save(1, request(1, 'First tab'));
    const result = await second.save(1, request(1, 'Second tab'));
    expect(result.status).toBe('stale');
    expect((await second.open(1)).file.details.name).toBe('First tab');
  });

  it('brings the samples back after a reset and reports a missing file', async () => {
    const storage = memoryStorage();
    const desk = browserDesk(engine, storage, [request(0, 'Sample')]);
    await desk.save(1, request(1, 'Changed'));
    clearFiles(storage);
    expect((await desk.open(1)).file.details.name).toBe('Sample');
    await expect(desk.open(9)).rejects.toThrow('no file');
    await expect(desk.save(9, request(0))).rejects.toThrow('no file');
  });

  it('calls a visitor without a name "Visitor" and keeps nothing that was refused', async () => {
    const storage = memoryStorage();
    const strict: Engine = {
      ...engine,
      Save: (current, number, wanted, who) =>
        (JSON.parse(wanted) as SaveRequest).details.name
          ? engine.Save(current, number, wanted, who)
          : '{"status":"invalid","problems":{"name":["Fill this in."]}}',
    };
    const desk = browserDesk(strict, storage, []);
    keepName(storage, '   ');
    expect((await desk.save(null, request(0, ''))).status).toBe('invalid');
    expect(await desk.list()).toEqual([]);
    await desk.save(null, request(0));
    expect((await desk.open(1)).history).toEqual([{ version: 1, who: 'Visitor' }]);
  });
});

describe('the desk on the server', () => {
  const answer = (status: number, body: unknown = {}) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );

  beforeEach(() => vi.stubGlobal('sessionStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('asks for a key when the server refuses it', async () => {
    answer(401);
    await expect(serverDesk().list()).rejects.toThrow(KeyRefused);
  });

  it('returns a conflict as a result, not as a failure', async () => {
    answer(409, { status: 'stale' });
    expect(await serverDesk().save(1, request(1))).toEqual({ status: 'stale' });
  });

  it('reports a failure of the server', async () => {
    answer(500);
    await expect(serverDesk().list()).rejects.toThrow('error 500');
  });

  it('sends the kept key and the request as JSON', async () => {
    answer(200, { status: 'saved' });
    keepKey('asha-test-key-0001');
    await serverDesk().save(null, request(0));
    const [address, sent] = vi.mocked(fetch).mock.calls[0];
    expect(address).toBe('/api/systems');
    expect(sent).toMatchObject({
      method: 'POST',
      headers: { 'X-Api-Key': 'asha-test-key-0001', 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(sent!.body as string)).toEqual(request(0));
  });

  it('returns a refused save as a result, not as a failure', async () => {
    const refused = { status: 'invalid', problems: { name: ['Fill this in.'] } };
    answer(400, refused);
    expect(await serverDesk().save(null, request(0, ''))).toEqual(refused);
    expect(await serverDesk().save(1, request(1, ''))).toEqual(refused);
  });

  it('reports a file that is not there', async () => {
    answer(404);
    await expect(serverDesk().open(9)).rejects.toThrow('no file');
  });
});
