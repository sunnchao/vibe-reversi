import { dispatchRoomAction } from '../../src/net/dispatch';
import { dispatchFriends, isValidFriendRequest, syncFriendsFast } from '../../src/friends/rooms';
import type { FriendRoom } from '../../src/friends/rooms';
import { ReversiCloudService, RoomDatabaseAdapter, RoomDocument } from '../../src/net/protocol';
import { UserProgress } from '../../src/net/storage';

const initializedSdks = new WeakSet<object>();

interface DirectCollection {
  doc?: (id: string) => {
    get?: () => Promise<{ data?: Record<string, unknown> | null }>;
    update?: (options: { data: Record<string, unknown> }) => Promise<unknown>;
  };
  where?: (query: Record<string, unknown>) => {
    update: (options: { data: Record<string, unknown> }) => Promise<unknown>;
  };
}

function isMissingCollection(error: unknown): boolean {
  const errCode = (error as { errCode?: number | string } | null)?.errCode;
  if (errCode === -502005 || errCode === '-502005') return true;
  const text = error instanceof Error ? error.message : String(error);
  return /collection not exists|Db or Table not exist|-502005/i.test(text);
}

async function ensureCollection(db: unknown, name: string): Promise<void> {
  const createCollection = (db as { createCollection?: (collectionName: string) => Promise<unknown> }).createCollection;
  if (typeof createCollection === 'function') {
    try { await createCollection.call(db, name); } catch {}
  }
}

interface TransactionStore {
  collection(name: string): {
    doc(id: string): {
      get(): Promise<{ data?: Record<string, unknown> | null }>;
      set(options: { data: Record<string, unknown> }): Promise<unknown>;
    };
  };
}

function transactionAdapter(store: TransactionStore): RoomDatabaseAdapter {
  return {
    async getRoom(roomId) {
      const result = await store.collection('rooms').doc(roomId).get();
      return (result.data as unknown as RoomDocument | null) ?? null;
    },
    async saveRoom(room) {
      const data = { ...room } as unknown as Record<string, unknown>;
      delete data._id;
      await store.collection('rooms').doc(room.roomId).set({ data });
    },
    async getUser(openId) {
      const result = await store.collection('users').doc(openId).get();
      return (result.data?.progress as UserProgress | undefined) ?? null;
    },
    async saveUser(openId, progress) {
      await store.collection('users').doc(openId).set({ data: { openId, progress } });
    },
  };
}

/**
 * Room mutations run in serializable transactions; `sync` heartbeats use a
 * single-read + throttled field-patch fast path to avoid lock contention.
 */
export async function main(event: unknown): Promise<unknown> {
  try {
    const cloud = require('wx-server-sdk');
    if (cloud && typeof cloud === 'object' && !initializedSdks.has(cloud)) {
      cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
      initializedSdks.add(cloud);
    }
    const openId = cloud.getWXContext().OPENID;
    if (typeof openId !== 'string' || !openId.trim()) {
      return { ok: false, error: '无法确认微信身份，请从微信重新进入' };
    }
    const input = event && typeof event === 'object' && !Array.isArray(event)
      ? event as Record<string, unknown>
      : {};
    if (input.action === 'ping' || (input.action === 'friends' && input.op === 'ping')) {
      return { ok: true };
    }
    if (input.action === 'friends' && !isValidFriendRequest(event)) {
      return { ok: false, error: '房间请求格式无效' };
    }
    const db = cloud.database({ throwOnNotFound: false });
    if (input.action === 'friends') {
      const runFriendsTransaction = () => db.runTransaction((transaction: TransactionStore) =>
        dispatchFriends({
          async get(code) {
            const result = await transaction.collection('friendRooms').doc(code).get();
            if (!result.data) return null;
            const data = { ...result.data };
            delete data._id;
            return data as unknown as FriendRoom;
          },
          async set(room) {
            const data = { ...room } as unknown as Record<string, unknown>;
            delete data._id;
            await transaction.collection('friendRooms').doc(room.code).set({ data });
          },
        }, event, openId),
      );
      const runFriends = async (): Promise<unknown> => {
        if (input.op === 'sync' && typeof input.code === 'string') {
          const collection = db.collection('friendRooms') as unknown as DirectCollection;
          const docRef = typeof collection?.doc === 'function' ? collection.doc(input.code) : undefined;
          if (typeof docRef?.get === 'function' && (typeof collection.where === 'function' || typeof docRef.update === 'function')) {
            const fast = await syncFriendsFast({
              async get(code) {
                const ref = code === input.code ? docRef : collection.doc!(code);
                const snapshot = await ref.get!();
                if (!snapshot.data) return null;
                const data = { ...snapshot.data };
                delete data._id;
                return data as unknown as FriendRoom;
              },
              async patchSeen(code, role, actor, patch) {
                const data = { ...patch } as Record<string, unknown>;
                delete data._id;
                if (typeof collection.where === 'function') {
                  await collection.where({
                    _id: code,
                    [role === 'host' ? 'hostId' : 'guestId']: actor,
                  }).update({ data });
                  return;
                }
                const ref = code === input.code ? docRef : collection.doc!(code);
                await ref.update!({ data });
              },
            }, event, openId);
            if (fast !== 'need-transaction') return fast;
          }
        }
        return runFriendsTransaction();
      };
      try {
        return await runFriends();
      } catch (error) {
        if (!isMissingCollection(error)) throw error;
        await ensureCollection(db, 'friendRooms');
        return await runFriends();
      }
    }
    if (input.action === 'selftest') {
      return await runCloudSelfTest(db, openId);
    }
    const runLegacyRoom = () => db.runTransaction((transaction: TransactionStore) =>
      dispatchRoomAction(new ReversiCloudService(transactionAdapter(transaction)), event, openId),
    );
    try {
      return await runLegacyRoom();
    } catch (error) {
      if (!isMissingCollection(error)) throw error;
      await ensureCollection(db, 'rooms');
      return await runLegacyRoom();
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const input = event && typeof event === 'object' && !Array.isArray(event)
      ? event as Record<string, unknown>
      : {};
    // Keep the raw cause in the cloud-function log; the client only receives the
    // generic message (and must not show it to players).
    console.error('[reversiRoom] action failed', input.action, input.op, detail);
    return {
      ok: false,
      // Friendly even for older clients that still render `error` verbatim.
      // The technical cause is in `detail` and the cloud-function log.
      error: '棋桌暂时有点忙，请稍后再试。',
      detail: detail.slice(0, 500),
      transient: true,
    };
  }
}

async function runCloudSelfTest(
  db: any,
  openId: string
): Promise<unknown> {
  const rooms = db.collection('rooms');
  const guestId = `selftest_guest_${Date.now()}`;
  const now = Date.now();
  const create = await dispatchRoomAction(
    new ReversiCloudService(transactionAdapter(db)),
    {
      action: 'createRoom',
      equippedSkills: ['bomb', 'shield', 'wait'],
      variant: 'skills',
    },
    openId
  ) as { ok: boolean; data?: RoomDocument; error?: string };
  if (!create.ok || !create.data) {
    return { ok: false, step: 'create', create };
  }
  const createdRoomId = create.data.roomId;
  const service = new ReversiCloudService(transactionAdapter(db));
  const join = await service.joinRoom({
    roomId: createdRoomId,
    openId: guestId,
    nickname: '云函数自检棋手',
    equippedSkills: ['steal', 'double', 'wait'],
    now: now + 1,
  });
  if (!join.ok || !join.data?.gameState) {
    return { ok: false, step: 'join', create, join };
  }
  const move = await service.submitMove({
    roomId: createdRoomId,
    openId,
    actionType: 'move',
    row: 2,
    col: 3,
    now: now + 2,
  });
  const sync = await service.syncState({
    roomId: createdRoomId,
    openId,
    now: now + 3,
  });
  const record = await rooms.doc(createdRoomId).get();
  const stored = record.data as RoomDocument | null;
  const result = {
    ok: Boolean(
      move.ok &&
      sync.ok &&
      stored?.gameState?.stepIndex === 1 &&
      stored.hostOpenId === openId
    ),
    roomId: createdRoomId,
    revision: stored?.revision,
    stepIndex: stored?.gameState?.stepIndex,
    blackPieces: stored?.gameState?.board.flat().filter((piece) => piece === 1).length,
    whitePieces: stored?.gameState?.board.flat().filter((piece) => piece === 2).length,
    hasSkills: Boolean(stored?.gameState?.players[1].equippedSkills.length),
    cleanup: false,
  };
  try {
    await rooms.doc(createdRoomId).remove();
    return { ...result, cleanup: true };
  } catch (error) {
    return {
      ...result,
      cleanup: false,
      cleanupError: error instanceof Error ? error.message : String(error),
    };
  }
}
