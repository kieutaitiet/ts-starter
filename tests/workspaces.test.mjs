import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

import { listUncheckedWorkspaces } from './workspaces.mjs';

test('app và package TypeScript đều được kiểm kiểu', () => {
  expect(listUncheckedWorkspaces(join(import.meta.dirname, '..'))).toEqual([]);
});

test('bắt được app thiếu script và thiếu tsconfig gốc', () => {
  const root = mkdtempSync(join(tmpdir(), 'ws-'));
  const dir = join(root, 'apps', 'web');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'main.ts'), '');
  expect(listUncheckedWorkspaces(root)).toEqual(['apps/web: thiếu script typecheck, extends tsconfig.base.json']);

  writeFileSync(join(dir, 'package.json'), '{"scripts":{"typecheck":"tsc -b"}}');
  writeFileSync(join(dir, 'tsconfig.json'), '{"extends":"../../tsconfig.base.json"}');
  expect(listUncheckedWorkspaces(root)).toEqual([]);
  rmSync(root, { recursive: true });
});
