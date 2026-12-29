// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah. Copies the parts of the .NET build that the page loads.
import { cpSync, rmSync } from 'node:fs';

const unused = /\.(br|gz|map)$|blazor\.webassembly/;
rmSync('public/engine', { recursive: true, force: true });
cpSync('../artifacts/engine/wwwroot/_framework', 'public/engine', {
  recursive: true,
  filter: (path) => !unused.test(path),
});
