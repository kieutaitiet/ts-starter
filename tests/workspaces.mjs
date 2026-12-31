import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SKIPPED = /(^|[\\/])(node_modules|dist|build|out|\.next)([\\/]|$)/;

// Workspace có TypeScript mà thiếu một trong hai thứ dưới thì CI không kiểm kiểu được nó.
export function listUncheckedWorkspaces(root) {
  return ['apps', 'packages'].flatMap((group) => {
    if (!existsSync(join(root, group))) return [];
    return readdirSync(join(root, group), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => {
        const dir = join(root, group, entry.name);
        const files = readdirSync(dir, { recursive: true }).filter((file) => !SKIPPED.test(file));
        if (!files.some((file) => /(?<!\.d)\.tsx?$/.test(file))) return [];
        const manifest = existsSync(join(dir, 'package.json'))
          ? JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
          : {};
        const hasBase = files.some(
          (file) =>
            /(^|[\\/])tsconfig[^\\/]*\.json$/.test(file) &&
            readFileSync(join(dir, file), 'utf8').includes('tsconfig.base.json'),
        );
        const missing = [
          !manifest.scripts?.typecheck && 'script typecheck',
          !hasBase && 'extends tsconfig.base.json',
        ].filter(Boolean);
        return missing.length ? [`${group}/${entry.name}: thiếu ${missing.join(', ')}`] : [];
      });
  });
}
