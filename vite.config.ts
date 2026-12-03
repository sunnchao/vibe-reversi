import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import uniModule from '@dcloudio/vite-plugin-uni';
import { friendsPreviewMiddleware } from './scripts/friends-preview';

const uni = (uniModule as unknown as { default?: typeof uniModule }).default ?? uniModule;
const manifest = JSON.parse(readFileSync(new URL('./uniapp/manifest.json', import.meta.url), 'utf8')) as {
  versionName?: string; versionCode?: string;
};
export default defineConfig({
  plugins: [{
    name: 'friends-preview-service',
    configureServer(server) { server.middlewares.use(friendsPreviewMiddleware()); },
    configurePreviewServer(server) { server.middlewares.use(friendsPreviewMiddleware()); },
  }, uni()],
  preview: { host: '0.0.0.0', port: 4175, strictPort: true },
  define: {
    __WECHAT_CLOUD_ENV__: JSON.stringify(process.env.WECHAT_CLOUD_ENV || ''),
    __APP_VERSION__: JSON.stringify(manifest.versionName ?? ''),
    __APP_VERSION_CODE__: JSON.stringify(manifest.versionCode ?? ''),
  },
  server: { strictPort: true },
});
