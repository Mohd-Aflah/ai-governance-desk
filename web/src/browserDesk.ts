// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import type { Desk } from './desk';
import type { FileWithHistory, SaveRequest, SaveResult } from './types';

/** The C# methods exported by Governance.Browser. They take and return JSON text. */
export interface Engine {
  ReadCatalogue(): string;
  Assess(answers: string): string;
  Save(current: string | null, number: number, request: string, who: string): string;
  PreparePaper(record: string): string;
}

interface DotnetModule {
  dotnet: {
    create(): Promise<{
      getAssemblyExports(name: string): Promise<{ Governance: { Browser: { Program: Engine } } }>;
    }>;
  };
}

const RECORDS = 'governance-desk-files-1';
const NAME = 'governance-desk-name';

export async function loadEngine(): Promise<Engine> {
  const address = new URL('engine/dotnet.js', document.baseURI).href;
  const { dotnet } = (await import(/* @vite-ignore */ address)) as DotnetModule;
  const runtime = await dotnet.create();
  return (await runtime.getAssemblyExports('Governance.Browser.dll')).Governance.Browser.Program;
}

export const readName = (storage: Storage) => storage.getItem(NAME) ?? '';
export const keepName = (storage: Storage, name: string) => storage.setItem(NAME, name.trim().slice(0, 60));

export function browserDesk(engine: Engine, storage: Storage, samples: SaveRequest[]): Desk {
  function read(): FileWithHistory[] {
    const text = storage.getItem(RECORDS);
    return text === null ? fillWithSamples() : (JSON.parse(text) as FileWithHistory[]);
  }

  function fillWithSamples(): FileWithHistory[] {
    storage.setItem(RECORDS, '[]');
    samples.forEach((sample) => save(null, sample, 'Sample data'));
    return JSON.parse(storage.getItem(RECORDS)!) as FileWithHistory[];
  }

  // Storage is read again for every save, so an edit made in another tab is noticed.
  function save(number: number | null, request: SaveRequest, who: string): SaveResult {
    const records = read();
    const current = records.find((record) => record.file.number === number);
    if (number !== null && !current) throw new Error('There is no file with this number.');
    const next = Math.max(0, ...records.map((record) => record.file.number)) + 1;
    const stored = current ? JSON.stringify(current.file) : null;
    const result = JSON.parse(engine.Save(stored, number ?? next, JSON.stringify(request), who)) as SaveResult;
    if (result.status === 'saved' && result.file && result.change) {
      const history = [...(current?.history ?? []), result.change];
      const others = records.filter((record) => record !== current);
      const all = [...others, { file: result.file, history }].sort((a, b) => a.file.number - b.file.number);
      storage.setItem(RECORDS, JSON.stringify(all));
    }
    return result;
  }

  return {
    local: true,
    catalogue: async () => JSON.parse(engine.ReadCatalogue()),
    assess: async (answers) => JSON.parse(engine.Assess(JSON.stringify(answers))),
    list: async () =>
      read().map(({ file }) => ({ file, assessment: JSON.parse(engine.Assess(JSON.stringify(file.details.answers))) })),
    open: async (number) => {
      const record = read().find(({ file }) => file.number === number);
      if (!record) throw new Error('There is no file with this number.');
      return JSON.parse(engine.PreparePaper(JSON.stringify(record)));
    },
    save: async (number, request) => save(number, request, readName(storage) || 'Visitor'),
  };
}

export function clearFiles(storage: Storage) {
  storage.removeItem(RECORDS);
}
