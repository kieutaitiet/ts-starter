import { spawnSync } from 'node:child_process';
import { expect, test } from 'vitest';
import guard from '../.claude/hooks/secret-guard.cjs';

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const read = (file_path) => ({ tool_name: 'Read', tool_input: { file_path } });

test.each([
  read('d:\\app\\.env'),
  read('/app/apps/web/.env.local'),
  read('/app/.dev.vars'),
  read('/home/u/key.pem'),
  { tool_name: 'Grep', tool_input: { pattern: 'KEY', path: '.env' } },
  bash('cat .env'),
  bash('grep KEY apps/api/.dev.vars | head'),
  { tool_name: 'PowerShell', tool_input: { command: 'Get-Content .\\.env.production' } },
  { tool_name: 'PowerShell', tool_input: { command: 'gci env:' } },
  bash('gh auth token'),
  bash('echo $STRIPE_SECRET_KEY'),
  bash('printenv'),
])('chặn %j', (input) => {
  expect(guard.isBlocked(input)).toBe(true);
});

test.each([
  read('/app/.env.example'),
  read('/app/src/env.ts'),
  bash('node -e "console.log(process.env.NODE_ENV)"'),
  bash('npm test'),
  bash('gh auth status'),
  { tool_name: 'Grep', tool_input: { pattern: 'import.meta.env', path: 'src' } },
])('cho qua %j', (input) => {
  expect(guard.isBlocked(input)).toBe(false);
});

test('hook trả mã 2 khi chặn hoặc đầu vào hỏng', () => {
  const run = (input) => spawnSync(process.execPath, ['.claude/hooks/secret-guard.cjs'], { input }).status;
  expect(run(JSON.stringify(read('.env')))).toBe(2);
  expect(run('hong')).toBe(2);
  expect(run(JSON.stringify(read('README.md')))).toBe(0);
});
