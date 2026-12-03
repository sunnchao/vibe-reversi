import { WECHAT_CLOUD_ENV } from '../../src/config/runtime';
import { avatarStorageKey, read, write } from './platform';
import * as roomClient from './room-client';

export const DEFAULT_SHARE_IMAGE = '/static/reversi-share.png';

const SHARE_CACHE_KEY = 'fanpan.share-card.snowmist.v1';
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

interface ShareImageCache {
  env: string;
  fileID: string;
  url: string;
  expiresAt: number;
}

type WechatCloudApi = NonNullable<ReturnType<typeof roomClient.getWechatCloud>>;

interface WechatFileSystem {
  copyFile?(options: {
    srcPath: string;
    destPath: string;
    success?: () => void;
    fail?: (err?: unknown) => void;
  }): void;
  unlink?(options: { filePath: string; success?: () => void; fail?: () => void }): void;
}

interface WechatGlobal {
  env?: { USER_DATA_PATH?: string };
  getFileSystemManager?: () => WechatFileSystem;
}

let memoryCache: ShareImageCache | null = null;
let inflight: Promise<string> | null = null;

export function resetShareImageCacheForTests(): void {
  memoryCache = null;
  inflight = null;
}

// #ifdef MP-WEIXIN
function readSavedCache(): ShareImageCache | null {
  if (memoryCache && memoryCache.env === WECHAT_CLOUD_ENV) return memoryCache;
  const saved = read<Partial<ShareImageCache> | null>(SHARE_CACHE_KEY, null);
  if (!saved || typeof saved !== 'object' || saved.env !== WECHAT_CLOUD_ENV) return null;
  if (typeof saved.fileID !== 'string' || !saved.fileID.startsWith('cloud://')) return null;
  const entry: ShareImageCache = {
    env: saved.env,
    fileID: saved.fileID,
    url: typeof saved.url === 'string' ? saved.url : '',
    expiresAt: Number(saved.expiresAt) || 0,
  };
  memoryCache = entry;
  return entry;
}

function hasUsableUrl(entry: ShareImageCache | null): boolean {
  return !!entry
    && entry.env === WECHAT_CLOUD_ENV
    && entry.url.startsWith('https://')
    && Number.isFinite(entry.expiresAt)
    && entry.expiresAt > Date.now() + REFRESH_MARGIN_MS;
}

function saveCache(entry: ShareImageCache): void {
  memoryCache = entry;
  write(SHARE_CACHE_KEY, entry);
}

function tryCopyFile(fs: WechatFileSystem, srcPath: string, destPath: string): Promise<boolean> {
  return new Promise(resolve => {
    if (!fs.copyFile) { resolve(false); return; }
    try {
      fs.copyFile({
        srcPath,
        destPath,
        success: () => resolve(true),
        fail: () => resolve(false),
      });
    } catch {
      resolve(false);
    }
  });
}

function unlinkFile(fs: WechatFileSystem, filePath: string): Promise<void> {
  return new Promise(resolve => {
    if (!fs.unlink) { resolve(); return; }
    try {
      fs.unlink({ filePath, success: () => resolve(), fail: () => resolve() });
    } catch {
      resolve();
    }
  });
}

async function prepareLocalShareFile(): Promise<{ filePath: string; cleanup?: () => Promise<void> } | null> {
  const wxGlobal = (globalThis as unknown as { wx?: WechatGlobal }).wx;
  const fs = wxGlobal?.getFileSystemManager?.();
  const userDataPath = wxGlobal?.env?.USER_DATA_PATH;
  if (fs?.copyFile && typeof userDataPath === 'string' && userDataPath.trim()) {
    const destPath = `${userDataPath.replace(/\/+$/, '')}/reversi-share-snowmist-v1.png`;
    if (await tryCopyFile(fs, DEFAULT_SHARE_IMAGE, destPath)
      || await tryCopyFile(fs, DEFAULT_SHARE_IMAGE.replace(/^\//, ''), destPath)) {
      return { filePath: destPath, cleanup: () => unlinkFile(fs, destPath) };
    }
  }
  return new Promise(resolve => {
    try {
      if (typeof uni === 'undefined' || typeof uni.getImageInfo !== 'function') {
        resolve(null);
        return;
      }
      uni.getImageInfo({
        src: DEFAULT_SHARE_IMAGE,
        success: res => resolve(res?.path ? { filePath: res.path } : null),
        fail: () => resolve(null),
      });
    } catch {
      resolve(null);
    }
  });
}

async function fetchTempUrl(cloud: WechatCloudApi, fileID: string): Promise<{ url: string; expiresAt: number } | null> {
  if (!cloud.getTempFileURL) return null;
  try {
    const response = await cloud.getTempFileURL({ fileList: [fileID] });
    const item = response?.fileList?.find(entry => entry && (!entry.fileID || entry.fileID === fileID));
    if (!item || (typeof item.status === 'number' && item.status !== 0)) return null;
    const url = typeof item.tempFileURL === 'string' ? item.tempFileURL.trim() : '';
    if (!url.startsWith('https://')) return null;
    const ttlSeconds = Math.min(86400, Math.max(600, Number(item.maxAge) || 7200));
    return { url, expiresAt: Date.now() + ttlSeconds * 1000 };
  } catch {
    return null;
  }
}

function getCloudApi(): WechatCloudApi | undefined {
  try {
    const fn = (roomClient as { getWechatCloud?: () => WechatCloudApi | undefined }).getWechatCloud;
    return typeof fn === 'function' ? fn() : undefined;
  } catch {
    return undefined;
  }
}

async function resolveWechatShareUrl(): Promise<string> {
  try {
    const cloud = getCloudApi();
    if (!cloud?.uploadFile || !cloud?.getTempFileURL) return DEFAULT_SHARE_IMAGE;

    const saved = readSavedCache();
    if (saved && hasUsableUrl(saved)) return saved.url;
    if (saved?.fileID) {
      const refreshed = await fetchTempUrl(cloud, saved.fileID);
      if (refreshed) {
        saveCache({ env: WECHAT_CLOUD_ENV, fileID: saved.fileID, ...refreshed });
        return refreshed.url;
      }
    }

    const localFile = await prepareLocalShareFile();
    if (!localFile) return DEFAULT_SHARE_IMAGE;
    try {
      const uploaded = await cloud.uploadFile({
        cloudPath: `share/card-snowmist-v1-${avatarStorageKey()}.png`,
        filePath: localFile.filePath,
      });
      const fileID = typeof uploaded?.fileID === 'string' ? uploaded.fileID.trim() : '';
      if (!fileID.startsWith('cloud://')) return DEFAULT_SHARE_IMAGE;
      const temp = await fetchTempUrl(cloud, fileID);
      if (!temp) return DEFAULT_SHARE_IMAGE;
      saveCache({ env: WECHAT_CLOUD_ENV, fileID, ...temp });
      return temp.url;
    } finally {
      await localFile.cleanup?.();
    }
  } catch {
    return DEFAULT_SHARE_IMAGE;
  }
}
// #endif

export function canResolveShareImage(): boolean {
  // #ifdef MP-WEIXIN
  const cloud = getCloudApi();
  return Boolean(cloud?.uploadFile && cloud?.getTempFileURL);
  // #endif
  return false;
}

export function getShareImageUrl(): string {
  // #ifdef MP-WEIXIN
  const cached = readSavedCache();
  if (cached && hasUsableUrl(cached)) return cached.url;
  // #endif
  return DEFAULT_SHARE_IMAGE;
}

export async function ensureShareImageUrl(): Promise<string> {
  // #ifdef MP-WEIXIN
  const current = getShareImageUrl();
  if (current.startsWith('https://')) return current;
  if (!inflight) {
    inflight = resolveWechatShareUrl().finally(() => {
      inflight = null;
    });
  }
  return await inflight;
  // #endif
  return DEFAULT_SHARE_IMAGE;
}
