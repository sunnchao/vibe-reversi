# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development commands

Run from the repository root with Node.js >= 22.12.0. Install with `npm ci`; the uni-app/DCloud packages are pinned together in the root lockfile.

| Command | What it runs |
| --- | --- |
| `npm run dev:h5` (or `npm run dev`) | H5 dev server at `http://localhost:5173/`. |
| `npm run build:h5`, then `npm run preview:h5` | Build `dist/build/h5/` and serve it at `http://localhost:4175/`. Both H5 servers use strict ports. |
| `npm run dev:mp-weixin` | Watch compile to `dist/dev/mp-weixin/`. |
| `npm run build:mp-weixin` (or `npm run build:wechat`) | Build `dist/build/mp-weixin/`. Import either WeChat output directory into WeChat DevTools as a Mini Program, not a Mini Game. |
| `npm run build:uniapp` | Build both H5 and WeChat targets. |
| `npm run typecheck:uniapp` / `npm run typecheck` | Vue SFCs via `vue-tsc` / root `src`, tests, and cloud functions via `tsc`. There is no separate lint script. |
| `npm test` | All Vitest suites under `tests/`. |
| `npm run test:uniapp` | Only `uniapp.test.ts` and `uniapp-navigation.test.ts`; it does not include the room-client, cloud-function, or viewport suites. |

```sh
npm test -- tests/uniapp-room-client.test.ts
npm test -- tests/uniapp-room-client.test.ts -t 'discards a response that arrives after stop'
```

**The unqualified `npm run build` and `npm run preview` are for the legacy Canvas app**, not uni-app. They produce the root `game.js` and serve `preview.html` on port 4173. `npm run build:wechat:legacy` writes the legacy `dist/wechat-*` projects.

## Architecture

- **Current client:** `uniapp/` is the Vue 3 + TypeScript production frontend for H5 and WeChat. `uniapp/pages.json` registers one native page; `uniapp/pages/index/index.vue` renders logical screens and binds platform lifecycle, layout, and input. `uniapp/lib/use-reversi.ts` owns screen and modal navigation, AI scheduling, match state, room reconciliation, and device-local records and progress. Change that state machine for internal navigation rather than adding a native route for each screen. `uniapp/lib/platform.ts` handles storage and feedback; `uniapp/lib/viewport.ts` computes native safe-area and capsule layout. H5 DOM and WeChat SDK calls belong in their respective uni-app conditional compilation branches.
- **Rules and replay:** `src/friends/game.ts` is the shared rules engine for local, AI, and online games. Its `FriendGame` uses a flat 64-square board and move history for undo and replay. It reuses board geometry from `src/core/board.ts` and search from `src/ai/ai.ts`, but owns the current classic and three-skill rules (`bomb`, `insight`, `charge`). The three chapters and skill unlocks are local progression; skill practice uses separate game state. The retained Canvas frontend (`src/game.ts`, `src/ui/`) uses the legacy engine in `src/core/engine.ts` and protocol in `src/net/`, with six skills, 20 stages, and the separate `rooms`/`users` collections.
- **Room authority:** `uniapp/lib/room-client.ts` sends `{ action: 'friends', op, ... }` to H5 `/api/friends` or the WeChat `reversiRoom` cloud function. Both use `src/friends/rooms.ts`, which checks actor, seat, and revision and reapplies shared game rules on the server. WeChat derives the actor from `OPENID`; the `friends` branch in `cloudfunctions/reversiRoom/index.ts` uses `friendRooms` transactions for game changes and disconnect decisions. Routine sync can patch heartbeat/profile fields without a transaction; the client uses a database watch when readable and falls back to polling. The controller rejects older revisions and rolls back optimistic moves on rejection. Other cloud room actions use the legacy dispatcher.
- **Local H5 rooms:** `vite.config.ts` mounts `scripts/friends-preview.ts` in both dev and preview. The middleware serializes requests through an in-memory store; both players must use the same server process, and restarting it clears rooms. Normal same-origin tabs share a player identity. Use “在另一窗口加入” (`peer=1`), a private window, or another device for the second player. A static H5 build has no API by itself and cannot join WeChat cloud rooms.

## WeChat and design outputs

- `scripts/uni.mjs` selects the target and loads root Vite env files (`.env.wechat.example` is the template for `WECHAT_APPID` and `WECHAT_CLOUD_ENV`; exported variables take precedence). Blank configuration supports a local tourist build without cloud multiplayer. Restart or rebuild after env changes. `scripts/uni-wechat.config.mjs` injects project metadata and bundles `cloudfunctions/reversiRoom/index.ts` directly as Node 18 CommonJS with `wx-server-sdk` external; do not use the generated legacy `index.js` as source.
- `npm run wechat:validate -- --compile-only` checks a locally built Mini Program. Compile and test commands do not deploy or verify live cloud behavior. Real cloud play requires deploying `reversiRoom` from the current output to the configured environment. See `README.md` for local multiplayer and env setup, and `wechat/RELEASE_PLAN.md` for the separate release workflow.
- `design/open-design/final/` is the visual reference, not the legacy Canvas or the polish prototype. `npm run design:import` regenerates `uniapp/styles/design.css` and imported assets from that snapshot. Preserve the handwritten refinements in `uniapp/styles/polish.css` and cross-platform overrides in `uniapp/styles/platform.css` when reimporting.
