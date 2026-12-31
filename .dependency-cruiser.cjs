const { existsSync, readdirSync } = require('node:fs');

const shared = '^apps/[^/]+/src/(components|hooks|lib|stores|types|utils|config)/';
// Để depcruise hiểu alias như "@/..." (Next.js). Nhiều app dùng alias khác nhau thì cần sửa chỗ này.
// shortcut: chỉ dùng tsconfig của một app, khi nhiều app có alias khác nhau thì chạy depcruise riêng từng app.
const tsConfig = readdirSync('apps')
  .flatMap((app) => [`apps/${app}/tsconfig.app.json`, `apps/${app}/tsconfig.json`])
  .find((path) => existsSync(path));

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'khong-resolve-duoc', severity: 'error', from: {}, to: { couldNotResolve: true, pathNot: '^/' } },
    {
      name: 'feature-khong-import-feature-khac',
      severity: 'error',
      from: { path: '^apps/([^/]+)/src/features/([^/]+)/' },
      to: { path: '^apps/$1/src/features/', pathNot: '^apps/$1/src/features/$2/' },
    },
    {
      name: 'features-khong-import-app',
      severity: 'error',
      from: { path: '^apps/[^/]+/src/features/' },
      to: { path: '^apps/[^/]+/src/app/' },
    },
    {
      name: 'shared-khong-import-len',
      severity: 'error',
      from: { path: shared },
      to: { path: '^apps/[^/]+/src/(app|features)/' },
    },
    {
      name: 'app-khong-import-cheo',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    { name: 'packages-khong-import-apps', severity: 'error', from: { path: '^packages/' }, to: { path: '^apps/' } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|build|\\.next|out|coverage|reports)/' },
    tsPreCompilationDeps: true,
    ...(tsConfig && { tsConfig: { fileName: tsConfig } }),
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
