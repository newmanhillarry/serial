// @ts-ignore
export const projectFiles = import.meta.glob([
  '/src/**/*.{ts,tsx,css}',
  '/package.json',
  '/vite.config.ts',
  '/tsconfig.json',
  '/index.html',
  '/.gitignore',
  '/README.md',
  '/app.py',
  '/requirements.txt',
  '/.env.example'
], { query: '?raw', import: 'default', eager: true });

export const MANIFEST_SELF_CODE = `// @ts-ignore
export const projectFiles = import.meta.glob([
  '/src/**/*.{ts,tsx,css}',
  '/package.json',
  '/vite.config.ts',
  '/tsconfig.json',
  '/index.html',
  '/.gitignore',
  '/README.md',
  '/app.py',
  '/requirements.txt',
  '/.env.example'
], { query: '?raw', import: 'default', eager: true });

export const MANIFEST_SELF_CODE = "";
`;
