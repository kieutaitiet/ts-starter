// Chỉ kiểm quy tắc đặt tên và comment (xem AGENTS.md).
import tseslint from 'typescript-eslint';

const casing = [
  { selector: 'default', format: ['camelCase'] },
  { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
  { selector: 'function', format: ['camelCase', 'PascalCase'] },
  // Next.js bắt route handler đặt tên theo HTTP method.
  { selector: 'function', filter: { regex: '^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$', match: true }, format: null },
  { selector: 'typeLike', format: ['PascalCase'] },
  // Tên do thư viện hoặc dữ liệu quyết định.
  { selector: ['import', 'property', 'objectLiteralMethod', 'typeMethod'], format: null },
  { selector: ['variable', 'parameter'], modifiers: ['destructured'], format: null },
];

export default [
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/out/**',
      '**/*.d.ts',
      '**/coverage/**',
      '**/reports/**',
      '**/.wrangler/**',
      '**/*.config.*',
    ],
  },
  {
    files: ['{apps,packages}/**/*.{ts,tsx,js,jsx,mjs}'],
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/naming-convention': ['error', ...casing],
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'hack', 'xxx'] }],
    },
  },
  {
    // Luật boolean cần thông tin kiểu nên chỉ áp cho TypeScript.
    files: ['apps/*/src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/naming-convention': [
        'error',
        ...casing,
        {
          selector: ['variable', 'parameter'],
          types: ['boolean'],
          format: ['PascalCase'],
          prefix: ['is', 'has', 'can', 'should'],
        },
        { selector: ['variable', 'parameter'], modifiers: ['destructured'], format: null },
      ],
    },
  },
];
