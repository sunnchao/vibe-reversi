/// <reference types="@dcloudio/types" />
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { transformSync } from 'esbuild';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { initPreContext, preJs } = require('@dcloudio/uni-cli-shared/dist/preprocess/index.js') as {
  initPreContext(platform: string): void;
  preJs(source: string, filename: string): string;
};

const filename = resolve('uniapp/lib/share-image.ts');
const source = readFileSync(filename, 'utf8');

interface MockCloud {
  uploadFile: ReturnType<typeof vi.fn>;
  getTempFileURL: ReturnType<typeof vi.fn>;
}

let storage: Map<string, unknown>;
let mockCloud: MockCloud | undefined;
let copyFile: ReturnType<typeof vi.fn<[options: { srcPath?: string; destPath?: string; success?: () => void; fail?: () => void }], void>>;
let unlink: ReturnType<typeof vi.fn<[options: { filePath?: string; success?: () => void; fail?: () => void }], void>>;
let getImageInfo: ReturnType<typeof vi.fn<[options: { src?: string; success?: (res: { path: string }) => void; fail?: () => void }], void>>;

function loadShareImageModule(platform: 'mp-weixin' | 'h5', env = 'cloud-env-1') {
  initPreContext(platform);
  const { code } = transformSync(preJs(source, filename), {
    loader: 'ts',
    format: 'cjs',
    target: 'es2020',
  });
  const module = { exports: {} };
  const dependencies = (name: string) => {
    if (name === '../../src/config/runtime') return { WECHAT_CLOUD_ENV: env };
    if (name === './platform') {
      return {
        avatarStorageKey: () => 'device_key_01',
        read: <T>(key: string, fallback: T) => (storage.has(key) ? (storage.get(key) as T) : fallback),
        write: (key: string, value: unknown) => {
          storage.set(key, JSON.parse(JSON.stringify(value)));
          return true;
        },
      };
    }
    if (name === './room-client') {
      return { getWechatCloud: () => mockCloud };
    }
    throw new Error(`Unexpected dependency: ${name}`);
  };
  new Function('require', 'module', 'exports', code)(dependencies, module, module.exports);
  return module.exports as typeof import('../uniapp/lib/share-image');
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
  storage = new Map();
  mockCloud = {
    uploadFile: vi.fn().mockResolvedValue({ fileID: 'cloud://cloud-env-1.bucket/share/card-snowmist-v1-device_key_01.png' }),
    getTempFileURL: vi.fn().mockResolvedValue({
      fileList: [{
        fileID: 'cloud://cloud-env-1.bucket/share/card-snowmist-v1-device_key_01.png',
        tempFileURL: 'https://cdn.tcb.qcloud.la/share/card.png',
        maxAge: 7200,
        status: 0,
      }],
    }),
  };
  copyFile = vi.fn(({ success }: { success?: () => void }) => success?.());
  unlink = vi.fn(({ success }: { success?: () => void }) => success?.());
  getImageInfo = vi.fn(({ fail }: { fail?: () => void }) => fail?.());
  vi.stubGlobal('wx', {
    env: { USER_DATA_PATH: 'wxfile://usr' },
    getFileSystemManager: () => ({ copyFile, unlink }),
  });
  vi.stubGlobal('uni', { getImageInfo });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('share-image cloud URL cache', () => {
  it('uploads the package share PNG once, caches the HTTPS URL, cleans up the copy, and dedupes concurrent calls', async () => {
    const mod = loadShareImageModule('mp-weixin');
    expect(mod.getShareImageUrl()).toBe('/static/reversi-share.png');

    const [first, second] = await Promise.all([mod.ensureShareImageUrl(), mod.ensureShareImageUrl()]);
    expect(first).toBe('https://cdn.tcb.qcloud.la/share/card.png');
    expect(second).toBe('https://cdn.tcb.qcloud.la/share/card.png');
    expect(copyFile).toHaveBeenCalledTimes(1);
    expect(copyFile).toHaveBeenCalledWith(expect.objectContaining({
      srcPath: '/static/reversi-share.png',
      destPath: 'wxfile://usr/reversi-share-snowmist-v1.png',
    }));
    expect(mockCloud?.uploadFile).toHaveBeenCalledTimes(1);
    expect(mockCloud?.uploadFile).toHaveBeenCalledWith({
      cloudPath: 'share/card-snowmist-v1-device_key_01.png',
      filePath: 'wxfile://usr/reversi-share-snowmist-v1.png',
    });
    expect(unlink).toHaveBeenCalledWith(expect.objectContaining({
      filePath: 'wxfile://usr/reversi-share-snowmist-v1.png',
    }));
    expect(mockCloud?.getTempFileURL).toHaveBeenCalledTimes(1);

    // Subsequent sync and async calls hit cache without uploading or requesting again.
    expect(mod.getShareImageUrl()).toBe('https://cdn.tcb.qcloud.la/share/card.png');
    expect(await mod.ensureShareImageUrl()).toBe('https://cdn.tcb.qcloud.la/share/card.png');
    expect(mockCloud?.uploadFile).toHaveBeenCalledTimes(1);
    expect(mockCloud?.getTempFileURL).toHaveBeenCalledTimes(1);

    // Cold reload from persistent storage also stays warm until 5 min before expiry.
    const reloaded = loadShareImageModule('mp-weixin');
    expect(reloaded.getShareImageUrl()).toBe('https://cdn.tcb.qcloud.la/share/card.png');
  });

  it('refreshes an expired URL using the cached fileID without re-uploading, and invalidates on env change', async () => {
    const mod = loadShareImageModule('mp-weixin');
    await mod.ensureShareImageUrl();
    expect(mockCloud?.uploadFile).toHaveBeenCalledTimes(1);

    // Advance into the 5-minute refresh margin before the 7200s expiry.
    vi.advanceTimersByTime((7200 - 299) * 1000);
    expect(mod.getShareImageUrl()).toBe('/static/reversi-share.png');

    mockCloud!.getTempFileURL.mockResolvedValueOnce({
      fileList: [{
        fileID: 'cloud://cloud-env-1.bucket/share/card-snowmist-v1-device_key_01.png',
        tempFileURL: 'https://cdn.tcb.qcloud.la/share/card-refreshed.png',
        maxAge: 7200,
        status: 0,
      }],
    });
    expect(await mod.ensureShareImageUrl()).toBe('https://cdn.tcb.qcloud.la/share/card-refreshed.png');
    expect(mockCloud?.uploadFile).toHaveBeenCalledTimes(1);
    expect(mockCloud?.getTempFileURL).toHaveBeenCalledTimes(2);

    // Switching cloud environments ignores the old env cache and uploads to the new env.
    const env2 = loadShareImageModule('mp-weixin', 'cloud-env-2');
    expect(env2.getShareImageUrl()).toBe('/static/reversi-share.png');
    await env2.ensureShareImageUrl();
    expect(mockCloud?.uploadFile).toHaveBeenCalledTimes(2);
  });

  it('falls back to uni.getImageInfo when FileSystemManager copy fails, and falls back to package path on cloud errors', async () => {
    copyFile.mockImplementation(({ fail }: { fail?: () => void }) => fail?.());
    getImageInfo.mockImplementation(({ success }: { success?: (res: { path: string }) => void }) => {
      success?.({ path: 'wxfile://tmp/reversi-share.png' });
    });
    const mod = loadShareImageModule('mp-weixin');
    expect(await mod.ensureShareImageUrl()).toBe('https://cdn.tcb.qcloud.la/share/card.png');
    expect(copyFile).toHaveBeenCalledTimes(2);
    expect(mockCloud?.uploadFile).toHaveBeenLastCalledWith(expect.objectContaining({
      filePath: 'wxfile://tmp/reversi-share.png',
    }));

    // Without cloud (tourist/offline), falls back gracefully to package path.
    storage.clear();
    mockCloud = undefined;
    const tourist = loadShareImageModule('mp-weixin');
    expect(await tourist.ensureShareImageUrl()).toBe('/static/reversi-share.png');
    expect(tourist.getShareImageUrl()).toBe('/static/reversi-share.png');

    // On upload failure, also falls back gracefully.
    mockCloud = {
      uploadFile: vi.fn().mockRejectedValue(new Error('network error')),
      getTempFileURL: vi.fn(),
    };
    const failing = loadShareImageModule('mp-weixin');
    expect(await failing.ensureShareImageUrl()).toBe('/static/reversi-share.png');
  });

  it('always returns the local package path in H5 builds', async () => {
    const h5 = loadShareImageModule('h5');
    expect(h5.canResolveShareImage()).toBe(false);
    expect(h5.getShareImageUrl()).toBe('/static/reversi-share.png');
    expect(await h5.ensureShareImageUrl()).toBe('/static/reversi-share.png');
    expect(mockCloud?.uploadFile).not.toHaveBeenCalled();
  });
});
