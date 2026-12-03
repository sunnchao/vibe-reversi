/// <reference types="vite/client" />
import type { FriendRequest, FriendResponse, FriendRoom } from '../../src/friends/rooms';
import { WECHAT_CLOUD_ENV } from '../../src/config/runtime';
import { previewIdentity } from './platform';

interface CloudWatcher {
  close(): void | Promise<unknown>;
}
interface CloudWatchSnapshot {
  docs?: Array<FriendRoom & { _id?: string }>;
}
interface CloudWatchOptions {
  onChange(snapshot: CloudWatchSnapshot): void;
  onError?(error: unknown): void;
}
interface CloudDatabase {
  collection(name: string): {
    doc?(id: string): { watch?(options: CloudWatchOptions): CloudWatcher };
    where?(query: Record<string, unknown>): { watch?(options: CloudWatchOptions): CloudWatcher };
  };
}
interface CloudApi {
  init(options: { env: string; traceUser: boolean }): void;
  callFunction(options: { name: string; data: FriendRequest | { action: 'ping' } }): Promise<{ result: FriendResponse }>;
  database?(options?: { env?: string }): CloudDatabase;
  uploadFile?(options: { cloudPath: string; filePath: string }): Promise<{ fileID?: string }>;
  getTempFileURL?(options: { fileList: string[] }): Promise<{
    fileList?: Array<{ fileID?: string; tempFileURL?: string; maxAge?: number; status?: number }>;
  }>;
}

const INITIAL_POLL_MS = 900;
const POLL_INTERVAL_MS = 1500;
const PUSH_HEARTBEAT_MS = 4500;
const NUDGE_DEBOUNCE_MS = 120;
const WARMUP_TTL_MS = 4 * 60 * 1000;
// The platform already times a function out; this only stops a hung call from
// stalling the polling loop until the mini program itself gives up.
const CALL_TIMEOUT_MS = 8000;
const MAX_POLL_INTERVAL_MS = 6000;

/**
 * Transport, cloud-function and timing failures are ours to absorb. Only
 * rule-level rejections (room full, invite expired, illegal move…) may ever be
 * shown to a player.
 */
export function isTransientFailure(response: FriendResponse): boolean {
  if (typeof response.transient === 'boolean') return response.transient;
  // Older deployed clients/functions do not send the flag yet.
  return /云端服务暂不可用|暂时无法连接|棋桌连接中断|棋桌服务暂不可用|云函数需要更新|云环境|部署|环境、集合/.test(response.error ?? '');
}

// The SDK is shared by every room client in the same mini-program runtime.
const initializedCloudApis = new WeakSet<CloudApi>();
const warmedCloudApis = new WeakMap<CloudApi, number>();
const watchBlockedCloudApis = new WeakSet<CloudApi>();

export function getWechatCloud(): CloudApi | undefined {
  // #ifdef MP-WEIXIN
  const cloud = (globalThis as unknown as { wx?: { cloud?: CloudApi } }).wx?.cloud;
  if (WECHAT_CLOUD_ENV && cloud) {
    if (!initializedCloudApis.has(cloud)) {
      cloud.init({ env: WECHAT_CLOUD_ENV, traceUser: true });
      initializedCloudApis.add(cloud);
    }
    return cloud;
  }
  // #endif
}

export class FriendRoomClient {
  private identity = previewIdentity();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private closeActiveWatch: (() => void) | undefined;
  private resetPoll: (() => void) | undefined;
  private nudgePoll: (() => void) | undefined;
  private inflightMutations = 0;
  private generation = 0;

  warmup(): void {
    // #ifdef MP-WEIXIN
    try {
      const cloud = getWechatCloud();
      if (!cloud) return;
      const now = Date.now();
      if (now - (warmedCloudApis.get(cloud) ?? 0) < WARMUP_TTL_MS) return;
      warmedCloudApis.set(cloud, now);
      void Promise.resolve(cloud.callFunction({ name: 'reversiRoom', data: { action: 'ping' } }))
        .catch(() => { warmedCloudApis.delete(cloud); });
    } catch { /* Pre-warming is best-effort and never surfaces errors. */ }
    // #endif
  }

  nudge(): void {
    this.nudgePoll?.();
  }

  async request(request: FriendRequest): Promise<FriendResponse> {
    const isMutation = request.op !== 'sync';
    if (isMutation) this.inflightMutations++;
    try {
      const response = await this.sendRequest(request);
      if (isMutation && response.ok && response.room) this.resetPoll?.();
      return response;
    } finally {
      if (isMutation) this.inflightMutations = Math.max(0, this.inflightMutations - 1);
    }
  }

  private async sendRequest(request: FriendRequest): Promise<FriendResponse> {
    // #ifdef MP-WEIXIN
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const cloud = getWechatCloud();
      if (!cloud) return { ok: false, error: '好友联机需要配置微信云环境，可先体验独自练习与同屏切磋。', transient: true };
      const response = await Promise.race([
        cloud.callFunction({ name: 'reversiRoom', data: request }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('room call timeout')), CALL_TIMEOUT_MS);
        }),
      ]);
      if (!response.result || typeof response.result.ok !== 'boolean') {
        return { ok: false, error: '好友房云函数需要更新，请部署当前版本。', transient: true };
      }
      warmedCloudApis.set(cloud, Date.now());
      return response.result;
    } catch { return { ok: false, error: '暂时无法连接棋桌，请检查网络和云函数配置。', transient: true }; }
    finally { clearTimeout(timer); }
    // #endif
    // #ifdef H5
    const apiBase = (import.meta.env.VITE_FRIENDS_API_BASE || '').trim().replace(/\/+$/, '');
    const unavailable = '当前静态预览页暂未连接联机服务，请使用微信小程序或本地联机预览体验好友对战';
    const developmentHelp = import.meta.env.DEV
      ? '（开发提示：运行 npm run dev:h5 或 npm run preview:h5，或配置 VITE_FRIENDS_API_BASE。）' : '';
    return new Promise(resolve => uni.request({
      url: `${apiBase}/api/friends`, method: 'POST', timeout: 10000, data: request,
      header: { 'Content-Type': 'application/json', 'X-Preview-Player': this.identity },
      success: response => {
        const data = response.data as FriendResponse;
        if (response.statusCode === 404 || typeof data !== 'object' || data === null) {
          resolve({ ok: false, error: unavailable + developmentHelp, transient: true });
        } else if (response.statusCode === 200 && typeof data.ok === 'boolean') {
          resolve(data);
        } else {
          resolve({ ok: false, error: '棋桌服务暂不可用，请稍后重试。', transient: true });
        }
      },
      fail: () => resolve({ ok: false, error: '棋桌连接中断，请检查网络后重试。', transient: true }),
    }));
    // #endif
    // #ifndef H5 || MP-WEIXIN
    return { ok: false, error: '当前端支持独自练习和同屏切磋，好友房请使用微信小程序或 H5。' };
    // #endif
  }

  watch(
    code: string,
    onRoom: (room: FriendRoom, color?: 1 | 2) => void,
    onStatus: (status: 'connected' | 'reconnecting', error?: string) => void,
    profile?: () => { name?: string; avatar?: string },
  ) {
    this.stop();
    const generation = this.generation;
    let pushLive = false;
    let failures = 0;

    const schedule = (delayMs: number) => {
      if (generation !== this.generation) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(poll, delayMs);
    };
    const nextInterval = () => pushLive ? PUSH_HEARTBEAT_MS : POLL_INTERVAL_MS;
    this.resetPoll = () => schedule(nextInterval());
    this.nudgePoll = () => schedule(NUDGE_DEBOUNCE_MS);

    const poll = async () => {
      if (generation !== this.generation) return;
      if (this.inflightMutations > 0) {
        schedule(nextInterval());
        return;
      }
      // Sync carries the display profile as well: a player who edits their
      // name/avatar after creating a room should reach the other seat too.
      const response = await this.request({ action: 'friends', op: 'sync', code, ...(profile?.() ?? {}) });
      if (generation !== this.generation) return;
      if (response.ok && response.room) {
        failures = 0;
        onStatus('connected'); onRoom(response.room, response.color);
      } else {
        failures++;
        // A single dropped poll is normal on mobile networks. Only a repeated
        // failure deserves a reconnect indicator; rule-level failures are final.
        if (failures > 1 || !isTransientFailure(response)) onStatus('reconnecting', response.error);
      }
      if (generation === this.generation) {
        // Back off while the service is unreachable instead of hammering it.
        const delay = failures
          ? Math.min(POLL_INTERVAL_MS * 2 ** (failures - 1), MAX_POLL_INTERVAL_MS)
          : nextInterval();
        schedule(delay);
      }
    };

    // #ifdef MP-WEIXIN
    this.startRealtimeWatch(code, generation, room => {
      pushLive = true;
      failures = 0;
      onStatus('connected');
      onRoom(room, undefined);
    }, () => {
      const wasLive = pushLive;
      pushLive = false;
      if (wasLive && generation === this.generation) schedule(POLL_INTERVAL_MS);
    });
    // #endif

    schedule(INITIAL_POLL_MS);
  }

  // #ifdef MP-WEIXIN
  private startRealtimeWatch(
    code: string,
    generation: number,
    onPush: (room: FriendRoom) => void,
    onDowngrade: () => void,
  ) {
    try {
      const cloud = getWechatCloud();
      if (!cloud || watchBlockedCloudApis.has(cloud) || typeof cloud.database !== 'function') return;
      const collection = cloud.database({ env: WECHAT_CLOUD_ENV }).collection('friendRooms');
      const docTarget = typeof collection?.doc === 'function' ? collection.doc(code) : undefined;
      const whereTarget = !docTarget?.watch && typeof collection?.where === 'function'
        ? collection.where({ code })
        : undefined;
      const watchFn = docTarget?.watch
        ? docTarget.watch.bind(docTarget)
        : whereTarget?.watch
          ? whereTarget.watch.bind(whereTarget)
          : undefined;
      if (!watchFn) return;

      let closed = false;
      let watcher: CloudWatcher | undefined;
      const closeTarget = (target: CloudWatcher, deferClose: boolean) => {
        const invoke = () => {
          try { void Promise.resolve(target.close()).catch(() => {}); } catch {}
        };
        // Deferring close out of WeChat's synchronous initWatch callback prevents its
        // internal state machine from logging `current state (CLOSED) does not accept ...`.
        if (deferClose) setTimeout(invoke, 0);
        else invoke();
      };
      const teardown = (deferClose = false) => {
        if (closed) return;
        closed = true;
        if (this.closeActiveWatch === teardown) this.closeActiveWatch = undefined;
        if (watcher) {
          const target = watcher;
          watcher = undefined;
          closeTarget(target, deferClose);
        }
      };
      this.closeActiveWatch = teardown;
      watcher = watchFn({
        onChange: snapshot => {
          if (closed || generation !== this.generation) return;
          const raw = snapshot?.docs?.[0];
          if (!raw || raw.code !== code || typeof raw.rev !== 'number' || !raw.game) {
            // Empty snapshot on an existing room means client read permission is disabled;
            // remember for this session and close asynchronously.
            watchBlockedCloudApis.add(cloud);
            teardown(true);
            onDowngrade();
            return;
          }
          const copy = { ...raw };
          delete copy._id;
          onPush(copy as FriendRoom);
        },
        onError: () => {
          if (closed || generation !== this.generation) return;
          teardown(true);
          onDowngrade();
        },
      });
      if (closed && watcher) {
        const target = watcher;
        watcher = undefined;
        closeTarget(target, true);
      }
    } catch {
      onDowngrade();
    }
  }
  // #endif

  stop() {
    this.generation++;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.resetPoll = undefined;
    this.nudgePoll = undefined;
    this.closeActiveWatch?.();
    this.closeActiveWatch = undefined;
  }
}
