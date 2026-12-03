import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Mirror vite.config.ts so tests see the same release version the app ships.
const manifest = JSON.parse(readFileSync(new URL('./uniapp/manifest.json', import.meta.url), 'utf8')) as {
  versionName?: string; versionCode?: string;
};
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(manifest.versionName ?? ''),
    __APP_VERSION_CODE__: JSON.stringify(manifest.versionCode ?? ''),
  },
  test: { include: ['tests/**/*.test.ts'] },
});
